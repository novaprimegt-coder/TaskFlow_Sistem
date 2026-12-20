import assert from 'node:assert/strict'
export async function schedule(p,shift=false){
  const el=id=>p.locator('#'+id),click=()=>p.locator('#tfAccountDetails [data-do=next]').click()
  await el('sleep0_start').fill('22:00')
  await el('sleep0_end').fill('06:00')
  await click()
  await el('workMode').locator('input[value="'+(shift?'alternate':'none')+'"]').check()
  if(shift) {
    await el('place').locator('input[value=fixed]').check()
    await el('anchor').fill('2026-12-19')
    await el('shiftStart').fill('08:00')
    await el('after').fill('120')
    await el('flex').locator('input[value=yes]').check()
    await p.getByText('Leer',{exact:true}).click()
    await el('breaks0_start').fill('13:00')
    await el('breaks0_end').fill('13:30')
  }
  await click()
  await p.locator('[data-do="busy:meals"]').click()
  await el('busy0_start').fill('12:00');await el('busy0_end').fill('13:00')
  await p.locator('#tfAccountDetails .chip').filter({hasText:'Estudio'}).click()
  await click()
  assert.equal(await p.locator('#tfAccountDetails details').count(),7)
}
export async function brand(p,kind='empresa'){
  await p.locator('#brandType input[value="'+kind+'"]').check()
  await p.fill('#brandName','Escuela de Ejemplo')
  await p.fill('#slogan','Un día a la vez')
  await p.fill('#activity','Enseñamos hábitos de estudio')
  for(const name of ['representative','acceptFee','acceptPaypal']){
    assert.equal(await p.isChecked('#'+name),false)
    await p.check('#'+name)
  }
}
