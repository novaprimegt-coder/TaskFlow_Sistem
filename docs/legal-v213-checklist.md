# V213 — Revisión legal previa a lanzamiento comercial

Base V212. Centro legal in-app y página pública estática `politicas.html` con 30 secciones. No se modifican flujos de pago, permisos, ubicación, publicidad, eliminación, almacenamiento ni backend. El cambio de versión requiere nueva aceptación local.

## Fuentes revisadas (8 diciembre 2026)

- Decreto 6-2003, Ley de Protección al Consumidor y Usuario: https://www.congreso.gob.gt/detalle_pdf/decretos/240 ; arts. 47 a 52: https://abo.gt/ley-proteccion-consumidor-usuario
- DIACO, trámite de aprobación y registro de contratos de adhesión: https://diaco.gob.gt/contratos-de-adhesion
- DIACO, reclamaciones: https://diaco.gob.gt/tramite-de-queja/
- Decreto 47-2008, comunicaciones y firmas electrónicas: https://www.congreso.gob.gt/detalle_pdf/decretos/13076
- Decreto 27-2003, protección integral de niñez y adolescencia: https://www.congreso.gob.gt/detalle_pdf/decretos/220
- Decreto 33-98, derechos de autor: https://abo.gt/ley-derecho-autor-derechos-conexos
- Google Play, datos del usuario y eliminación de cuentas: https://support.google.com/googleplay/android-developer/answer/10144311
- Google Play, pagos: https://support.google.com/googleplay/android-developer/answer/9858738

## Pendientes críticos: no confundir redacción con cumplimiento

1. Confirmar identificación legal real del proveedor (persona individual o entidad registrada), domicilio, correo privado de soporte/privacidad y responsable de atender derechos y reclamaciones. No inventar NIT, registro ni dirección.
2. Revisar con abogado colegiado de Guatemala la aplicabilidad de contratos de adhesión y su aprobación/registro por DIACO, mecanismo de quejas, facturación y tratamiento fiscal. No declarar autorización inexistente.
3. Auditar necesidad y proporcionalidad de género y región obligatoria para cuenta adulta; distinguir requisitos de servicio de consentimiento publicitario libre. Verificar que rechazar permisos opcionales no impida el uso esencial.
4. Verificar con cuentas de prueba eliminación remota en Firebase, Supabase ADS, registros de región, datos pendientes y respaldos; definir retenciones, plazos y excepciones documentados. Crear vía externa de solicitud de borrado si se distribuye en Google Play. La página legal pública no es por sí sola una vía de borrado.
5. Verificar las protecciones de menores, edades sin cuenta, anuncios generales y obligaciones de Families según distribución. No depender solo de edad declarada.
6. Verificar inventario de datos, accesos administrativos, transferencias internacionales, contratos con proveedores, incidentes, retención y controles de privacidad. Verificar todos los permisos de personalización y analítica.
7. Validar pagos reales, precio, impuestos, renovación, retracto, devolución, cancelación y facturación conforme al canal. Google Play exige su sistema de facturación para compras digitales salvo excepciones aplicables. No ofrecer prueba gratuita sin plan activo y comprobado.
8. Auditar licencias de personajes, ilustraciones, música, marcas, fuentes y otros recursos. El aviso de no afiliación no concede licencias.
9. Mantener versión y evidencia de aceptación por cuenta, fecha, documento, idioma y cambios; actualmente solo se conserva versión local. Mantener el historial y separar consentimiento opcional de condiciones.
10. TaskFlow ADS Manager tiene repositorio separado: incorporar condiciones comerciales del anunciante a su contratación, validar aceptación, reglas de saldo/reembolsos y revisión de campañas; esta actualización no altera dicho panel.
11. Validar cobertura internacional según mercados reales; no declarar cumplimiento global ni inmunidad legal.

No se acredita que las operaciones pendientes se hayan completado.
