# TaskFlow 12.34 · Registro Personal y Business

Versión de revisión del 19 de diciembre de 2026 para `novaprimegt-coder/TaskFlow_Sistem`. Base de la rama `main` en `95cbf6c332cc7d7bb7e1c4ee8bc6e883c5092a6b`. El punto de entrada es `index.html` en la raíz. El registro requiere el servicio de cuentas actualizado.

## Recorrido de la persona usuaria

En «Perfil → Crear cuenta», el tipo de cuenta determina el formulario. Una identidad mantiene un único tipo y las sesiones existentes conservan su acceso.

| Paso de Personal | Datos y resultado |
| --- | --- |
| 1. Sueño y descanso | Horas de dormir y despertar por día. Se pueden separar los días laborables del fin de semana. Las reservas sugeridas de 30 minutos para descanso y 15 para imprevistos son ajustables. |
| 2. Trabajo y turnos | Sin trabajo, horario fijo, variable por día, rotación o 24 × 24. En los turnos se usa como referencia un inicio conocido. Se indica lugar, tiempo de recuperación y posibles actividades durante pausas autorizadas. |
| 3. Ocupaciones y metas | Se pueden añadir estudios, traslados, comidas, familia, siestas, recuperación y otras actividades. Se elige al menos un objetivo. |
| 4. Tu tiempo disponible | Muestra los próximos siete días, el promedio diario y los intervalos de cada día antes de las reservas. Permite corregir los horarios antes de crear la cuenta. |

El cálculo une intervalos superpuestos, respeta los cruces de medianoche y descuenta las reservas una sola vez por día. El resultado mínimo es cero. La disponibilidad depende de la información que declara cada persona. Las pausas laborales se muestran por separado. La pantalla de disponibilidad calcula una semana habitual. «Perfil → Mi disponibilidad» permite editarla después del registro.

En la ficha de una rutina se compara el tiempo del primer día con los bloques disponibles. Para el plan se estima la duración del próximo día de práctica. La sugerencia usa hora de Guatemala, considera las demás rutinas programadas que siguen activas y avisa si faltan minutos continuos. El usuario mantiene el control sobre la hora elegida. Las sugerencias dependen de la duración declarada y del horario vigente. Pueden variar si cambia el turno o el contenido de la rutina.

## Registro comercial

Business está destinado a marcas en Guatemala. El formulario admite Empresa o Emprendimiento. Pide nombre visible, eslogan y actividad. El responsable declara que representa a la marca y que la cuenta será de uso comercial. El formulario solicita una edad de 18 años o más y región de Guatemala. El acceso regional de Comunidades se valida con la información privada de registro.

El catálogo usa el nombre comercial y la ficha presenta también el eslogan y la actividad. La declaración de representación no acredita la existencia legal ni la titularidad de la marca. Se mantienen los controles separados de identidad y banco para vendedores.

El alta gratuita solicita dos aceptaciones independientes y desmarcadas inicialmente.

- TaskFlow aplica el 30 % sobre el monto solicitado al retirar, siguiendo la regla de liquidación existente. El mínimo bruto es Q600.00. Sobre Q600.00 corresponden Q180.00 de comisión y quedan Q420.00 antes de tarifas externas.
- Si interviene PayPal, se aplica aparte la tarifa que corresponda a la operación. El registro enlaza las [tarifas de PayPal en Guatemala](https://www.paypal.com/gt/business/paypal-business-fees). No fija una tasa universal ni realiza cargos.

El servidor exige ambas aceptaciones y guarda la versión `gt-retiro30-paypal-v1` y la fecha de aceptación. Los registros anteriores conservan su acceso sin que se les atribuya una aceptación retroactiva. ADS continúa con su formulario comercial independiente en ADS Manager.

## Datos y compatibilidad

- `services/communities/signup.js` contiene las validaciones comunes de la app y el servicio. `taskflow-account-setup.js` presenta ambos recorridos. `taskflow-registration-v204.js` conserva la integración con los controles de edad y región.
- `tf_gt.signup_profiles` usa el identificador de la sesión autenticada. La asignación del tipo y los datos de alta se confirman en una transacción. La tabla tiene seguridad por fila. Los horarios y las aceptaciones quedan fuera de las respuestas públicas y del registro publicitario.
- La acción `account` recibe `register` y `setup` al crear una cuenta. En accesos posteriores devuelve el perfil propio. Repetir el registro con el mismo tipo conserva la información ya guardada. Con otro tipo se rechaza. La acción `availability` admite solo Personal y comprueba la revisión de los datos para evitar que dos ediciones simultáneas se sobrescriban.
- El borrador inicial se mantiene en memoria. Si la identidad ya se creó y el servicio aún no confirmó el registro, la pestaña puede reintentar con los datos de registro vinculados a ese usuario. La contraseña queda fuera de esos datos. Una vez confirmado el alta se elimina la copia de reintento.

## Orden de publicación

1. Verificar la revisión de `main` y la función activa. Si hay cambios posteriores a la base indicada, integrar solo los archivos modificados y repetir las pruebas.
2. Confirmar que `005-exclusive.sql` ya esté aplicada. Aplicar una vez `services/communities/006-signup.sql` sobre el esquema privado. La migración agrega la tabla de perfiles. Conservar los registros y los parámetros de la operación actual.
3. Desplegar `taskflow-communities` desde `services/communities/index.ts` con `signup.js`, `accounts.mjs`, `common.mjs`, `core.mjs`, `content.mjs`, `finance.mjs`, `groups.mjs`, `business.mjs` y `region.mjs`. Conservar los secretos, el origen admitido y la validación de Firebase de la función actual.
4. Consultar `GET /health` desde el origen admitido. Para activar el nuevo cliente se espera HTTP 200 con `{"ok":true,"signup":1}`. La interfaz comprueba esta capacidad antes de solicitar una identidad nueva a Firebase. Coordinar la actualización con la del cliente para evitar que versiones anteriores intenten altas incompletas.
5. Publicar TaskFlow_Sistem manteniendo las rutas de la raíz, `t57/`, `communities/` y `services/communities/`. Verificar el cambio de caché `signup217` en una instalación previa y en una nueva. Esta versión mantiene el repositorio ADS Manager sin cambios.
6. Validar en el entorno de destino el inicio de sesión existente y un alta de prueba de cada tipo. Revisar la lectura privada del horario después de volver a entrar, la separación de marca y la persistencia de aceptaciones. Mantener el estado de cobros y retiros. El alta no requiere transferir dinero.

En caso de incidencia, restaurar el cliente y la función anteriores de forma coordinada. Conservar la tabla y las aceptaciones. Identificar cualquier alta interrumpida antes de reintentar y comprobar el acceso de cuentas existentes.

## Verificación local

Se completaron 33 grupos de verificación local. Pasaron 16 de validación general, uno de audiencia de ADS, 14 de Comunidades y registro, uno del controlador HTTP y uno de caché. Se revisaron también la sintaxis de 128 archivos de JavaScript y el tipado de la función con Deno.

Las pruebas usaron Chromium con Playwright, PostgreSQL temporal y Deno. La app se ejecutó desde su entrada real con identidades y datos ficticios. Los servicios externos de Firebase, región y pagos se simularon. Se comprobó el controlador HTTP de la función con una base local, incluido el rechazo de solicitudes sin autorización. Las solicitudes válidas utilizaron identidades de prueba.

| Grupo | Qué se revisó |
| --- | --- |
| Registro | Personal mediante SDK y REST, Empresa mediante SDK y Emprendimiento mediante REST. Las dos aceptaciones comienzan desmarcadas. Se impide el alta con datos incompletos o con un servicio aún incompatible. |
| Horarios | Sueño, intervalos nocturnos, turnos rotativos y 24 × 24, traslapes, pausas, márgenes, edición, recuperación de sesión y limpieza del formulario. |
| Presentación | Comprobación de desbordamiento a 320, 360, 390, 430, 768 y 1280 píxeles. Acceso a ADS y navegación de Comunidades con controles táctiles. |
| Servidor | Aislamiento de perfiles, roles, transacciones, revisiones concurrentes, consentimiento, exclusión de datos privados, restauración, errores de origen y autenticación. |
| Regresiones | Inicio, perfil, políticas, región, edad, anuncios, progreso, compras, retiros, devoluciones y publicación gratuita. Verificación de archivos y caché con el servidor local en línea y desconectado. |

Los casos de alta se encuentran en `services/communities/tests/signup-model.mjs`, `signup-storage.mjs` y `signup-app.mjs`. Para reproducirlos se necesitan Node.js, Playwright con Chromium y el cliente `postgres`. Ejecutar con una base PostgreSQL desechable en `127.0.0.1:55791` según `tests/fixtures.mjs`. Esas pruebas reconstruyen sus datos locales y solo se deben usar en el entorno aislado.

La verificación local no sustituye la comprobación en el dispositivo y los servicios publicados. Quedan fuera de estas pruebas los cobros, retiros y cuentas reales.
