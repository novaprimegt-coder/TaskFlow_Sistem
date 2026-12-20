"""Prepare mobile MP4s for approved TaskFlow Drive videos. No analytics calls."""
from hashlib import sha256
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, HTTPRedirectHandler, build_opener
import json
import math
import os
import re
import shutil
import subprocess
import time

CATALOG = "https://firestore.googleapis.com/v1/projects/taskflow-b0ece/databases/(default)/documents/adsPublicCampaigns"
ROOT = "https://vgjpzvkfzahziwzwwkbx.supabase.co/functions/v1/"
API = ROOT + "taskflow-ads-rendition-v1215"
PLAY = ROOT + "taskflow-ads-media-drive-v1212/play/"
LIMIT = 8 * 1024 * 1024
IDENTIFIER = re.compile(r"[A-Za-z0-9_-]{3,128}")


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def request(url, data=None, headers=None, bound=4*1024*1024, timeout=40):
    for attempt in range(3):
        try:
            with build_opener(NoRedirect).open(Request(url, data=data, headers=headers or {}), timeout=timeout) as r:
                value = r.read(bound+1)
                if len(value) > bound:
                    raise ValueError("oversized response")
                return value
        except HTTPError as err:
            if err.code < 500 and err.code not in (408, 429):
                raise
            if attempt == 2:
                raise
        except (URLError, TimeoutError, ConnectionError):
            if attempt == 2:
                raise
        time.sleep(2 ** attempt)


def protected(action, key, data=b"", headers=None):
    url = os.environ["ACTIONS_ID_TOKEN_REQUEST_URL"]
    url += ("&" if "?" in url else "?") + "audience=taskflow-ads-rendition-v1215"
    value = json.loads(request(url, headers={"Authorization":"Bearer "+os.environ["ACTIONS_ID_TOKEN_REQUEST_TOKEN"]}))["value"]
    return json.loads(request(API+"/"+action+"/"+key, data, {**(headers or {}),"Authorization":"Bearer "+value}, timeout=145))


def approved_videos(doc):
    f = doc.get("fields", {})
    val = lambda x, k: x.get(k, {}).get("stringValue", "")
    cid = val(f, "campaignId")
    if not IDENTIFIER.fullmatch(cid) or not doc["name"].endswith("/"+cid):
        return
    if val(f, "status") != "active" or val(f, "approvalStatus") != "approved":
        return
    for row in f.get("ads", {}).get("arrayValue", {}).get("values", [])[:12]:
        ad = row.get("mapValue", {}).get("fields", {})
        aid, src = val(ad,"id"), val(ad,"src")
        if val(ad,"type") != "video" or not IDENTIFIER.fullmatch(aid):
            continue
        key = cid + "/" + aid
        if re.fullmatch(re.escape(PLAY+key+"/")+r"[\da-fA-F-]{36}",src):
            yield key, src


def catalog():
    token, seen = "", set()
    while token not in seen:
        seen.add(token)
        params = {"pageSize":50}
        if token:
            params["pageToken"] = token
        page = json.loads(request(CATALOG+"?"+urlencode(params), bound=56*1024*1024))
        for doc in page.get("documents", []):
            yield from approved_videos(doc)
        token = page.get("nextPageToken")
        if not token:
            return
    raise ValueError("pagination")


def encoder():
    if not (shutil.which("ffmpeg") and shutil.which("ffprobe")):
        subprocess.run(["sudo","apt-get","update","-qq"], check=True, timeout=150)
        subprocess.run(["sudo","apt-get","install","-y","--no-install-recommends","ffmpeg"],check=True,timeout=180)


def run(argv):
    return subprocess.run(argv, env={"PATH":os.environ["PATH"]}, check=True, timeout=360,
                          stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.PIPE).stdout


def encode(source, dest, duration, compact=False):
    if not math.isfinite(duration) or not 9.95 <= duration <= 180.05:
        raise ValueError("duration")
    # Reserve space for audio and the container. No shell interpolation of media metadata.
    for factor in (0.92, 0.69):
        rate = min(650 if compact else 1450, int(factor*LIMIT*8/1000/duration)-64)
        run(["ffmpeg","-nostdin","-v","error","-y","-protocol_whitelist","file",
             "-format_whitelist","mov,mp4,m4a,3gp,3g2,mj2,matroska,webm","-threads","3",
             "-i",str(source),"-map","0:v:0","-map","0:a:0?","-map_metadata","-1","-t",str(duration),
             "-vf","scale=1080:1920:flags=lanczos,setsar=1,fps=24",
             "-c:v","libx264","-threads","3","-preset","veryfast","-profile:v","high","-level","4.0",
             "-pix_fmt","yuv420p","-b:v",f"{rate}k","-maxrate",f"{rate}k","-bufsize",f"{rate if compact else 2*rate}k",
             "-g","48","-c:a","aac","-b:a","56k","-movflags","+faststart",str(dest)])
        if 0 < dest.stat().st_size <= LIMIT:
            break
    else:
        raise ValueError("size")
    info = json.loads(run(["ffprobe","-v","error","-show_streams","-show_format","-of","json",str(dest)]))
    video = next(v for v in info["streams"] if v["codec_type"]=="video")
    actual = float(info["format"]["duration"])
    if (video["codec_name"],video["width"],video["height"])!=("h264",1080,1920) or not math.isfinite(actual) or abs(actual-duration)>.25:
        raise ValueError("verification")
    return actual


def original(src, path, expected):
    # Bounded byte ranges work with both long Drive uploads and limited HTTP gateways.
    with build_opener(NoRedirect).open(Request(src, method="HEAD"), timeout=30) as response:
        length = int(response.headers["Content-Length"])
        if not 1 <= length <= 500*1024*1024 or response.headers.get_content_type() not in ("video/mp4","video/webm"):
            raise ValueError("original")
    step, digest = 16*1024*1024, sha256()
    with path.open("wb") as f:
        for start in range(0, length, step):
            end = min(start+step,length)-1
            chunk = request(src, headers={"Range":f"bytes={start}-{end}"},bound=end-start+1,timeout=90)
            if len(chunk)!=end-start+1:
                raise ValueError("range")
            digest.update(chunk)
            f.write(chunk)
    if expected and digest.hexdigest()!=expected:
        raise ValueError("source changed")
    return digest.hexdigest()


def mobile_copy(key, src, manifest, folder, cache):
    # Mantener la copia de mejor calidad para redes rápidas. Para la red lenta
    # reutilizar el MP4 ya verificado en vez de descargar de nuevo el original 4K.
    if manifest["bytes"]*8/manifest["duration"] < 880000:
        return "already_small"
    try:
        mini=json.loads(request(API+"/compact-info/"+key))
        if mini.get("source")==src and 0<mini["bytes"]<manifest["bytes"]:
            return "available"
    except HTTPError as e:
        if e.code!=404:
            raise
    if manifest.get("url")!=API+"/media/"+key:
        raise ValueError("wrong host")
    data=request(API+"/media/"+key,bound=LIMIT,timeout=75)
    if len(data)!=manifest["bytes"]:
        raise ValueError("size mismatch")
    digest=sha256(data).hexdigest()
    if ("low",digest) not in cache:
        encoder()
        source=folder/"primary.mp4"
        source.write_bytes(data)
        dest=folder/("compact-"+digest+".mp4")
        seconds=encode(source,dest,float(manifest["duration"]),compact=True)
        cache[("low",digest)]=(dest,seconds)
    dest,seconds=cache[("low",digest)]
    out=dest.read_bytes()
    if len(out)>=len(data):
        return "already_small"
    info=protected("save-compact",key,out,{"Content-Type":"video/mp4","X-Original-Source":src,
       "X-SHA256":sha256(out).hexdigest(),"X-Input-SHA256":digest,"X-Duration":str(seconds),
       "X-Width":"1080","X-Height":"1920"})
    if not info.get("ok") or request(API+"/compact/"+key,headers={"Range":"bytes=0-1023"},bound=1024)!=out[:1024]:
        raise ValueError("compact playback")
    print(f"Verified compact video, {len(out)} bytes, {seconds:.2f}s",flush=True)
    return "verified"


def process(key, src, cache, folder):
    try:
        manifest = json.loads(request(API+"/manifest/"+key))
    except HTTPError as e:
        if e.code!=404:
            raise
        manifest={}
    if manifest.get("source")==src and manifest.get("bytes",0)>0:
        return mobile_copy(key,src,manifest,folder,cache)
    try:
        job = protected("source",key)
    except HTTPError as e:
        if e.code==404:
            return "inactive"
        raise
    if job["source"]!=src:
        return "changed"
    expected = job.get("hash")
    duration = float(job["duration"])
    if expected and not re.fullmatch(r"[a-f0-9]{64}",expected):
        raise ValueError("invalid fingerprint")
    if expected and (expected,duration) in cache:
        digest = expected
        path, seconds = cache[(expected,duration)]
    else:
        encoder()
        source = folder/"input"
        digest = original(src,source,expected)
        path = folder/(digest+".mp4")
        seconds = encode(source,path,duration)
        cache[(digest,duration)] = (path,seconds)
        source.unlink()
    data=path.read_bytes()
    out=protected("ingest",key,data,{"Content-Type":"video/mp4","X-Original-Source":src,
       "X-SHA256":sha256(data).hexdigest(),"X-Input-SHA256":digest,"X-Duration":str(seconds),
       "X-Width":"1080","X-Height":"1920"})
    if not out.get("ok") or request(API+"/media/"+key,headers={"Range":"bytes=0-1023"},bound=1024)!=data[:1024]:
        raise ValueError("playback")
    print(f"Verified mobile video, {len(data)} bytes, {seconds:.2f}s", flush=True)
    mobile_copy(key,src,{"url":API+"/media/"+key,"bytes":len(data),"duration":seconds},folder,cache)
    return "verified"


def main():
    with TemporaryDirectory() as temp:
        results, cache = {}, {}
        for key,src in catalog():
            try:
                state=process(key,src,cache,Path(temp))
            except Exception as exc:
                state="failed"
                print("Video pending retry",type(exc).__name__,getattr(exc,"code",""),flush=True)
            results[state]=results.get(state,0)+1
            if results.get("verified",0)>=12:
                break
        print(results)
        if results.get("failed"):
            raise SystemExit(1)


if __name__=="__main__":
    main()
