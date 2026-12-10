/* Políticas compartidas por el primer ingreso y el menú de TaskFlow. */
(() => {
'use strict';
if (window.TaskFlowPoliciesV161) return;
const VERSION = '2026-12-08.v213';
const STORAGE_KEY = 'taskflow_policy_acceptance';
const policyMarkup = `<section class="policy-page" id="policyPage" aria-hidden="true" aria-label="Políticas de TaskFlow">
        <header class="policy-page-bar">
            <div class="policy-page-title"><span class="policy-brand-mark"><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 3 19 6v5c0 4.8-2.8 8.1-7 10-4.2-1.9-7-5.2-7-10V6l7-3Z"/><path d="M12 3v18"/><path d="M8.5 10.5h3.5"/></svg></span><div><strong>Políticas de TaskFlow</strong><span>Uso · Privacidad · Consumo · Publicidad · Membresías</span></div></div>
            <div class="policy-reading"><span id="policyReadingPercent">0%</span><small>LEÍDO</small></div>
            <div class="policy-progress-track" aria-hidden="true"><span id="policyProgressBar"></span></div>
        </header>
        <main class="policy-page-inner"><div class="policy-shell">
                    <section class="policy-hero">
                        <div class="policy-kicker">Centro legal y de transparencia</div>
                        <h3>Políticas de uso, privacidad y funcionamiento</h3>
                        <p>Estas políticas explican cómo funciona TaskFlow, qué datos guarda, qué significan sus sistemas de hábitos, tareas, puntos, recompensas y tienda, y cuáles son las responsabilidades del usuario al utilizarlo.</p>
                        <div class="policy-meta">
                            <div><span>Versión</span><strong>V213 · Políticas de TaskFlow</strong></div>
                            <div><span>Última actualización</span><strong>8 de diciembre de 2026</strong></div>
                            <div><span>Almacenamiento principal</span><strong>Dispositivo y nube según función</strong></div>
                            <div><span>Ámbito</span><strong>TaskFlow</strong></div>
                        </div>
                    </section>

                    <div class="policy-notice"><strong>Importante:</strong> TaskFlow es una herramienta personal de organización, disciplina y progreso. Estas políticas explican de forma clara cómo funciona el servicio, qué información conserva, qué responsabilidades tiene el usuario y qué límites existen. No sustituyen asesoría jurídica, médica, financiera ni profesional.</div>

                    <section class="policy-overview" aria-label="Resumen de políticas">
                        <div class="policy-overview-head">
                            <div><span class="policy-mini-kicker">Resumen rápido</span><h4>Lo esencial antes de continuar</h4></div>
                            <span class="policy-count-pill">30 secciones</span>
                        </div>
                        <div class="policy-overview-grid">
                            <article><span class="policy-overview-icon privacy"><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="9" cy="8" r="3"/><path d="M3.5 18c.8-3 2.6-4.7 5.5-4.7 1.4 0 2.6.4 3.5 1.1"/><path d="m17 11 4 1.6v3c0 2.5-1.4 4.3-4 5.4-2.6-1.1-4-2.9-4-5.4v-3L17 11Z"/><path d="m15.5 15.8 1 1 2-2"/></svg></span><div><strong>Privacidad</strong><small>Control de la información registrada.</small></div></article>
                            <article><span class="policy-overview-icon progress"><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 19V5"/><path d="M4 19h16"/><path d="m7 15 4-4 3 2 5-6"/><circle cx="7" cy="15" r=".8" fill="currentColor" stroke="none"/><circle cx="11" cy="11" r=".8" fill="currentColor" stroke="none"/><circle cx="14" cy="13" r=".8" fill="currentColor" stroke="none"/><circle cx="19" cy="7" r=".8" fill="currentColor" stroke="none"/></svg></span><div><strong>Progreso</strong><small>Puntos, rangos, rachas y penalizaciones.</small></div></article>
                            <article><span class="policy-overview-icon reward"><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 10h16v10H4z"/><path d="M12 10v10"/><path d="M3 7h18v3H3z"/><path d="M12 7H8.5A2.5 2.5 0 1 1 11 4.5L12 7Z"/><path d="M12 7h3.5A2.5 2.5 0 1 0 13 4.5L12 7Z"/></svg></span><div><strong>Recompensas</strong><small>Reglas de recompensas y tienda.</small></div></article>
                            <article><span class="policy-overview-icon safety"><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 3 19 6v5c0 4.8-2.8 8.1-7 10-4.2-1.9-7-5.2-7-10V6l7-3Z"/><path d="M12 15.6s-3-1.8-3-4a1.8 1.8 0 0 1 3-1.3 1.8 1.8 0 0 1 3 1.3c0 2.2-3 4-3 4Z"/></svg></span><div><strong>Responsabilidad</strong><small>Uso consciente, salud y decisiones personales.</small></div></article>
                        </div>
                    </section>

                    <nav class="policy-toc" aria-label="Índice de políticas">
                        <a href="#pol-terms"><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h5"/><path d="M9 12h6M9 15h6"/><path d="m9 18 1.2 1.2L12.5 17"/></svg>Términos de uso</a>
                        <a href="#pol-privacy"><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="9" cy="8" r="3"/><path d="M3.5 18c.8-3 2.6-4.7 5.5-4.7 1.4 0 2.6.4 3.5 1.1"/><path d="m17 11 4 1.6v3c0 2.5-1.4 4.3-4 5.4-2.6-1.1-4-2.9-4-5.4v-3L17 11Z"/><path d="m15.5 15.8 1 1 2-2"/></svg>Privacidad</a>
                        <a href="#pol-storage"><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6"/><path d="M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/></svg>Datos guardados</a>
                        <a href="#pol-permissions"><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 8h18c0-1-3-1-3-8"/><path d="M10 20h4"/></svg>Notificaciones y permisos</a>
                        <a href="#pol-gamification"><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 19V5"/><path d="M4 19h16"/><path d="m7 15 4-4 3 2 5-6"/><circle cx="7" cy="15" r=".8" fill="currentColor" stroke="none"/><circle cx="11" cy="11" r=".8" fill="currentColor" stroke="none"/><circle cx="14" cy="13" r=".8" fill="currentColor" stroke="none"/><circle cx="19" cy="7" r=".8" fill="currentColor" stroke="none"/></svg>Puntos y rangos</a>
                        <a href="#pol-rewards"><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 10h16v10H4z"/><path d="M12 10v10"/><path d="M3 7h18v3H3z"/><path d="M12 7H8.5A2.5 2.5 0 1 1 11 4.5L12 7Z"/><path d="M12 7h3.5A2.5 2.5 0 1 0 13 4.5L12 7Z"/></svg>Recompensas</a>
                        <a href="#pol-store"><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 10v10h16V10"/><path d="M3 10h18l-2-6H5l-2 6Z"/><path d="M8 20v-6h8v6"/><path d="M3 10c.3 1.7 1.3 2.5 3 2.5S8.7 11.7 9 10c.3 1.7 1.3 2.5 3 2.5s2.7-.8 3-2.5c.3 1.7 1.3 2.5 3 2.5s2.7-.8 3-2.5"/></svg>Tienda</a>
                        <a href="#pol-health"><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20.8 5.8c-2-2-5.2-1.8-7 .3L12 8.2l-1.8-2.1c-1.8-2.1-5-2.3-7-.3-2.1 2.1-2.1 5.5 0 7.6L12 21l4-3.6"/><path d="M3.5 14h4l1.4-3 2.1 6 1.8-4h3.2"/></svg>Salud y ejercicio</a>
                        <a href="#pol-money"><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><ellipse cx="9" cy="7" rx="5" ry="2.5"/><path d="M4 7v4c0 1.4 2.2 2.5 5 2.5.7 0 1.3-.1 1.9-.2"/><path d="M4 11v4c0 1.4 2.2 2.5 5 2.5"/><ellipse cx="16" cy="14" rx="4" ry="2"/><path d="M12 14v4c0 1.1 1.8 2 4 2s4-.9 4-2v-4"/></svg>Metas económicas</a>
                        <a href="#pol-content"><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M15 9.5a4 4 0 1 0 0 5"/></svg>Contenido e identidad</a>
                        <a href="#pol-security"><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><path d="M12 14v3"/></svg>Seguridad</a>
                        <a href="#pol-backup"><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="6" width="18" height="12" rx="2"/><path d="m5 14 2-5h10l2 5"/><circle cx="16.5" cy="15.5" r=".8" fill="currentColor" stroke="none"/><circle cx="19" cy="15.5" r=".8" fill="currentColor" stroke="none"/></svg>Respaldo</a>
                        <a href="#pol-third"><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m8 4 4-2 4 2-4 2-4-2Z"/><path d="M8 4v4l4 2 4-2V4"/><path d="m3 12 4-2 4 2-4 2-4-2Z"/><path d="M3 12v4l4 2 4-2v-4"/><path d="m13 12 4-2 4 2-4 2-4-2Z"/><path d="M13 12v4l4 2 4-2v-4"/></svg>Servicios externos</a>
                        <a href="#pol-minors"><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="5" r="2"/><path d="M12 7v6"/><path d="m12 9-5 2M12 9l5 2"/><path d="m12 13-3 7M12 13l3 7"/></svg>Menores</a>
                        <a href="#pol-rights"><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 6h7M15 6h5"/><circle cx="13" cy="6" r="2"/><path d="M4 12h3M11 12h9"/><circle cx="9" cy="12" r="2"/><path d="M4 18h10M18 18h2"/><circle cx="16" cy="18" r="2"/></svg>Control de datos</a>
                        <a href="#pol-liability"><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 3 2.8 20h18.4L12 3Z"/><path d="M12 9v5"/><circle cx="12" cy="17" r=".8" fill="currentColor" stroke="none"/></svg>Responsabilidad</a>
                        <a href="#pol-changes"><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 8V4h4"/><path d="M5.5 5.5A8 8 0 1 1 4 14"/></svg>Cambios</a>
                        <a href="#pol-law"><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 3v18M7 6h10M4 8l-3 6h6L4 8ZM20 8l-3 6h6l-3-6Z"/><path d="M7 21h10"/></svg>Marco aplicable</a>
                        <a href="#pol-contact"><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8" cy="10" r="2"/><path d="M5.5 15c.6-1.8 1.5-2.7 2.5-2.7s1.9.9 2.5 2.7M13 9h5M13 12h5M13 15h3"/></svg>Responsable</a>
                                            <a href="#pol-ads-topics">Publicidad en TaskFlow</a>
                        <a href="#pol-membership">Membresía Sin anuncios</a>
                        <a href="#pol-payments">Pagos, precios y facturación</a>
                        <a href="#pol-refunds">Cancelación, retracto y reembolsos</a>
                        <a href="#pol-advertisers">Condiciones de publicidad y anunciantes</a>
                        <a href="#pol-retention">Conservación y eliminación de información</a>
                        <a href="#pol-security-incidents">Incidentes y vulnerabilidades</a>
                        <a href="#pol-acceptable-use">Uso aceptable y suspensión</a>
                        <a href="#pol-data-transfers">Transferencias, proveedores y almacenamiento técnico</a>
                        <a href="#pol-support">Reclamaciones y solución de controversias</a>
                        <a href="#pol-final">Vigencia, transparencia y derechos irrenunciables</a>
                    </nav>

                    <section class="policy-section" id="pol-terms">
                        <h4><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h5"/><path d="M9 12h6M9 15h6"/><path d="m9 18 1.2 1.2L12.5 17"/></svg>1. Términos y condiciones de uso</h4>
                        <p>TaskFlow es una aplicación de organización personal, hábitos, tareas, rutinas, disciplina y motivación. Al pulsar Aceptar y continuar se manifiesta la aceptación de estas condiciones de uso. La aceptación no sustituye los permisos opcionales ni autoriza cargos.</p><ul><li>Se concede una licencia limitada, no exclusiva y revocable por causas justificadas para usar la aplicación conforme a estas condiciones y a la ley. No se transfieren derechos de propiedad intelectual.</li><li>El usuario debe utilizar datos veraces, proteger su cuenta y respetar los derechos de terceros. No debe falsificar resultados ni utilizar el servicio para cometer fraude.</li><li>Las estadísticas, XP y recompensas son indicadores internos; no constituyen dinero, deuda, salario ni una garantía de resultados.</li><li>Las funciones gratuitas no requieren necesariamente una cuenta; la sincronización y determinadas prestaciones requieren identificación. Las compras requieren aceptación separada de sus condiciones comerciales.</li></ul>
                    </section>

                    <section class="policy-section" id="pol-privacy">
                        <h4><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="9" cy="8" r="3"/><path d="M3.5 18c.8-3 2.6-4.7 5.5-4.7 1.4 0 2.6.4 3.5 1.1"/><path d="m17 11 4 1.6v3c0 2.5-1.4 4.3-4 5.4-2.6-1.1-4-2.9-4-5.4v-3L17 11Z"/><path d="m15.5 15.8 1 1 2-2"/></svg>2. Política de privacidad</h4>
                        <p><strong>Resumen:</strong> utilizamos información para prestar el servicio, autenticar la cuenta, sincronizar el progreso, proteger el sistema y, cuando corresponda, gestionar compras. La publicidad personalizada y la analítica opcional requieren autorizaciones independientes.</p><ul><li>Datos de cuenta: nombre, correo electrónico, edad declarada, género solicitado en el registro y foto de perfil si se aporta. Firebase Authentication gestiona las credenciales; no deben escribirse en notas ni enviarse a anunciantes.</li><li>Registro administrativo de cuentas: cuando inicias sesión en TaskFlow, se sincronizan de forma privada el identificador autenticado de Firebase, correo y nombre visible cuando existan, la verificación del correo y las fechas de sincronización. Solo el personal con permiso administrativo firmado puede consultar este registro en Control ADS; no se entrega a los anunciantes ni autoriza la elaboración de perfiles publicitarios. La sincronización no recopila tus tareas, hábitos ni ubicación.</li><li>Datos personales de uso: tareas, hábitos, categorías, cursos, rutinas, objetivos, horarios, progreso, rachas, recompensas, preferencias y registros financieros introducidos voluntariamente. Se guardan en el dispositivo y pueden sincronizarse con la cuenta según la función.</li><li>Datos regionales: para el registro de adultos se requiere una estimación de país y departamento o región mediante la conexión de red. El registro no continúa si se desactiva la detección o no se obtiene un resultado válido. No es una verificación de domicilio; los menores están exentos de esta detección.</li><li>Datos técnicos: dirección IP tratada por los servicios de conexión y seguridad, datos de sesión y funcionamiento necesarios para las operaciones. No se afirma que los proveedores externos carezcan de registros técnicos.</li><li>Publicidad: categorías de interés basadas en clics confirmados, edad declarada y zona aproximada cuando exista autorización aplicable; actividad y región voluntaria requieren permisos distintos. No se usa el contenido de hábitos, notas, tareas ni presupuesto para personalizar anuncios.</li><li>Compras: identificadores de transacción o suscripción, importe, moneda, estado y vigencia cuando se contrata una prestación. Los datos de tarjeta se introducen en el proveedor de pago.</li></ul><p>Evita introducir datos médicos sensibles, documentos de identidad, contraseñas bancarias, números completos de tarjeta o información confidencial de terceros en los campos personales. No se requiere una dirección exacta para el registro.</p>
                    </section>

                    <section class="policy-section" id="pol-storage">
                        <h4><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6"/><path d="M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/></svg>3. Datos guardados en el dispositivo</h4>
                        <p>El almacenamiento local permite conservar datos entre usos. Al iniciar sesión, las funciones de sincronización disponibles pueden transferir datos asociados a la cuenta a Firebase. Las preferencias y operaciones pendientes pueden mantenerse temporalmente en el dispositivo.</p><ul><li>El acceso sin conexión puede limitar funciones de nube, compras y sincronización. Verifica que el último cambio haya sido confirmado antes de cambiar de dispositivo.</li><li>El caché de la aplicación conserva recursos públicos necesarios para su carga; el almacenamiento personal del dispositivo debe protegerse contra el acceso de terceros.</li><li>Borrar la aplicación o sus datos locales no equivale necesariamente a eliminar la cuenta remota ni a cancelar una suscripción.</li><li>Las preferencias opcionales y los registros publicitarios se gestionan según las secciones correspondientes.</li></ul>
                    </section>

                    <section class="policy-section" id="pol-permissions">
                        <h4><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 8h18c0-1-3-1-3-8"/><path d="M10 20h4"/></svg>4. Notificaciones, compartir y permisos</h4>
                        <p>Los permisos del dispositivo se solicitan para funciones concretas. Puedes administrarlos desde la configuración del sistema operativo. Rechazarlos puede impedir la función que los necesita, sin convertir automáticamente un permiso opcional en obligatorio.</p><ul><li>Notificaciones: pueden verse afectadas por restricciones de batería, red y sistema operativo. No son un servicio de alarma crítica ni de emergencias.</li><li>Ubicación del reloj: con permiso, la ubicación del dispositivo se utiliza para ajustar la zona horaria. Es distinta de la estimación regional por conexión empleada en el registro. No se usa para perfilar publicidad.</li><li>Fotos: si seleccionas una imagen para tu perfil, procura contar con los derechos necesarios y no incluir datos confidenciales de otras personas.</li><li>Compartir: el usuario decide el destino; no envíes datos privados a servicios desconocidos.</li></ul>
                    </section>

                    <section class="policy-section" id="pol-gamification">
                        <h4><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 19V5"/><path d="M4 19h16"/><path d="m7 15 4-4 3 2 5-6"/><circle cx="7" cy="15" r=".8" fill="currentColor" stroke="none"/><circle cx="11" cy="11" r=".8" fill="currentColor" stroke="none"/><circle cx="14" cy="13" r=".8" fill="currentColor" stroke="none"/><circle cx="19" cy="7" r=".8" fill="currentColor" stroke="none"/></svg>5. Puntos, EXP, niveles, rangos, rachas y penalizaciones</h4>
                        <p>Los puntos, EXP, niveles, rangos, rachas y penalizaciones son instrumentos internos de motivación y no tienen valor monetario, jurídico ni profesional. Pueden variar según el cumplimiento y las reglas visibles en el sistema.</p><ul><li>Completar o desmarcar obligaciones puede aumentar, revertir o disminuir estadísticas. Un incumplimiento puede reiniciar ciclos conforme a las reglas vigentes.</li><li>La aplicación no certifica el cumplimiento real de actividades ni verifica los resultados personales.</li><li>Nunca se debe poner en riesgo la salud, el descanso, el presupuesto ni las obligaciones legales para conservar una racha. Una penalización interna no crea deuda ni obligación de pago.</li></ul>
                    </section>

                    <section class="policy-section" id="pol-rewards">
                        <h4><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 10h16v10H4z"/><path d="M12 10v10"/><path d="M3 7h18v3H3z"/><path d="M12 7H8.5A2.5 2.5 0 1 1 11 4.5L12 7Z"/><path d="M12 7h3.5A2.5 2.5 0 1 0 13 4.5L12 7Z"/></svg>6. Política de recompensas diarias</h4>
                        <p>Las recompensas diarias son sugerencias de consumo personal condicionadas al cumplimiento registrado. El presupuesto de referencia es de hasta Q20; el usuario puede gastar menos o no gastar.</p><ul><li>TaskFlow no entrega dinero, no financia compras ni adquiere automáticamente productos por el usuario.</li><li>La disponibilidad, precio, ingredientes y conveniencia deben comprobarse con el vendedor real. Evita compras incompatibles con tu salud o presupuesto.</li><li>El desbloqueo de una sugerencia no constituye una obligación de comprar ni un derecho a recibir dinero o mercancías.</li></ul>
                    </section>

                    <section class="policy-section" id="pol-store">
                        <h4><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 10v10h16V10"/><path d="M3 10h18l-2-6H5l-2 6Z"/><path d="M8 20v-6h8v6"/><path d="M3 10c.3 1.7 1.3 2.5 3 2.5S8.7 11.7 9 10c.3 1.7 1.3 2.5 3 2.5s2.7-.8 3-2.5c.3 1.7 1.3 2.5 3 2.5s2.7-.8 3-2.5"/></svg>7. Política de la Tienda especial</h4>
                        <p>La Tienda especial de TaskFlow es un mecanismo interno de sugerencias y desbloqueos, distinto de la contratación de una membresía o campaña publicitaria. Su apertura depende de las reglas de progreso visibles.</p><ul><li>Un incumplimiento puede reiniciar el ciclo; las recompensas pueden rotar o quedar temporalmente excluidas.</li><li>Los desbloqueos no son saldo, crédito ni premios en efectivo. El usuario decide si realiza una compra por su cuenta.</li><li>La disponibilidad y precio de bienes de terceros no están garantizados por una sugerencia. Esto no limita derechos derivados de una compra real efectuada a un proveedor.</li></ul>
                    </section>

                    <section class="policy-section policy-danger" id="pol-health">
                        <h4><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20.8 5.8c-2-2-5.2-1.8-7 .3L12 8.2l-1.8-2.1c-1.8-2.1-5-2.3-7-.3-2.1 2.1-2.1 5.5 0 7.6L12 21l4-3.6"/><path d="M3.5 14h4l1.4-3 2.1 6 1.8-4h3.2"/></svg>8. Salud, ejercicio y rutina física</h4>
                        <p>Las rutinas físicas y mentales son herramientas generales de motivación; no constituyen diagnóstico, tratamiento, terapia ni prescripción individual. No están diseñadas para emergencias.</p><ul><li>Adapta las metas a tu edad, capacidad, descanso y estado de salud. Suspende el ejercicio ante dolor agudo, mareo, desmayo o síntomas preocupantes y busca ayuda adecuada.</li><li>No sacrifiques alimentación, sueño, tratamiento médico o recuperación por una racha. Las sugerencias alimentarias no sustituyen consejo nutricional.</li><li>Si una rutina aumenta ansiedad, compulsión o malestar, reduce su exigencia o deja de utilizarla; busca apoyo profesional si lo necesitas.</li><li>El registro de cumplimiento es una declaración personal, no una evaluación clínica.</li></ul>
                    </section>

                    <section class="policy-section" id="pol-money">
                        <h4><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><ellipse cx="9" cy="7" rx="5" ry="2.5"/><path d="M4 7v4c0 1.4 2.2 2.5 5 2.5.7 0 1.3-.1 1.9-.2"/><path d="M4 11v4c0 1.4 2.2 2.5 5 2.5"/><ellipse cx="16" cy="14" rx="4" ry="2"/><path d="M12 14v4c0 1.1 1.8 2 4 2s4-.9 4-2v-4"/></svg>9. Meta económica diaria</h4>
                        <p>La misión Ganar Q100 y el sistema de presupuesto 50/30/20 son referencias educativas de productividad y planificación. No prometen ingresos ni rentabilidad; TaskFlow no es un banco, intermediario de inversiones ni entidad de crédito.</p><ul><li>El usuario registra sus cifras y decide cómo administrar su dinero. Verifica los cálculos y ajusta las categorías a tus necesidades reales.</li><li>No se solicitan claves bancarias en el presupuesto. Los importes registrados no acreditan titularidad, solvencia ni ingresos ante terceros.</li><li>Las penalizaciones internas no constituyen cobros, intereses ni deudas. Las suscripciones y campañas pagadas se rigen por condiciones comerciales separadas.</li></ul>
                    </section>

                    <section class="policy-section" id="pol-content">
                        <h4><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M15 9.5a4 4 0 1 0 0 5"/></svg>10. Contenido, identidad y propiedad intelectual</h4>
                        <p>La marca, software, interfaz y materiales propios de TaskFlow se protegen conforme a los derechos que correspondan a sus titulares. Las referencias a anime, personajes, música, obras o marcas ajenas no implican patrocinio, afiliación ni licencia otorgada por esos titulares.</p><ul><li>No se autoriza copiar, redistribuir o comercializar materiales protegidos sin permiso, sin perjuicio de las excepciones legales y licencias de código abierto aplicables.</li><li>El usuario conserva los derechos que tenga sobre su contenido y permite únicamente el tratamiento necesario para prestar las funciones que solicita.</li><li>No se autoriza subir contenido infractor ni utilizar fotos, música, marcas o material de terceros sin los permisos necesarios. Las reclamaciones de propiedad intelectual deben poder tramitarse con el responsable.</li></ul>
                    </section>

                    <section class="policy-section" id="pol-security">
                        <h4><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><path d="M12 14v3"/></svg>11. Seguridad</h4>
                        <p>La seguridad requiere medidas técnicas y organizativas proporcionales al riesgo. La autenticación y la separación de datos por cuenta forman parte del diseño del servicio. Ningún sistema es invulnerable.</p><ul><li>Usa una contraseña única, protege el dispositivo, cierra sesión en equipos compartidos y evita versiones modificadas o fuentes no confiables.</li><li>No compartas credenciales, códigos ni tokens. TaskFlow no debe solicitar tu contraseña por mensajes de soporte.</li><li>Ante acceso sospechoso, cambia tu contraseña y comunica el incidente por un canal verificado. No publiques datos de cuenta, registros privados ni capturas que los revelen.</li><li>El acceso administrativo a datos privados debe limitarse a personal autorizado, con finalidad legítima y controles de seguridad.</li></ul>
                    </section>

                    <section class="policy-section" id="pol-backup">
                        <h4><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="6" width="18" height="12" rx="2"/><path d="m5 14 2-5h10l2 5"/><circle cx="16.5" cy="15.5" r=".8" fill="currentColor" stroke="none"/><circle cx="19" cy="15.5" r=".8" fill="currentColor" stroke="none"/></svg>12. Pérdida de datos, respaldo y restauración</h4>
                        <p>La sincronización puede retrasarse o fallar por conexión, mantenimiento o problemas del dispositivo. Comprueba el estado antes de eliminar datos, reinstalar o cambiar de equipo.</p><ul><li>Conserva respaldo de información importante cuando exista una función disponible. La sincronización no equivale a una garantía de recuperación de todas las versiones.</li><li>Reinicio de progreso: puede eliminar XP, rachas y estadísticas, conservando las categorías y elementos que indica el diálogo. Con cuenta iniciada puede propagarse a otros dispositivos.</li><li>Eliminar cuenta es una operación diferente e irreversible para los datos efectivamente eliminados. Conserva una copia previa si la necesitas. Las obligaciones legales de conservación y datos de otros proveedores se tratan por separado.</li></ul>
                    </section>

                    <section class="policy-section" id="pol-third">
                        <h4><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m8 4 4-2 4 2-4 2-4-2Z"/><path d="M8 4v4l4 2 4-2V4"/><path d="m3 12 4-2 4 2-4 2-4-2Z"/><path d="M3 12v4l4 2 4-2v-4"/><path d="m13 12 4-2 4 2-4 2-4-2Z"/><path d="M13 12v4l4 2 4-2v-4"/></svg>13. Servicios externos</h4>
                        <p>La prestación utiliza servicios externos según la función: Google Firebase para autenticación y sincronización; Supabase para operaciones de publicidad, región y membresías; GeoJS como proveedor alternativo de estimación regional; PayPal para cobros cuando esté habilitado; GitHub Pages para distribución de recursos.</p><ul><li>Los proveedores pueden recibir los datos necesarios para su función y registros técnicos conforme a sus condiciones. La ubicación de sus servidores puede estar fuera del país del usuario.</li><li>Las operaciones con terceros no eliminan las responsabilidades legales de TaskFlow respecto del tratamiento que decide o encarga.</li><li>Consulta las políticas de <a href="https://firebase.google.com/support/privacy" target="_blank" rel="noopener noreferrer">Firebase</a>, <a href="https://supabase.com/privacy" target="_blank" rel="noopener noreferrer">Supabase</a>, <a href="https://www.geojs.io/privacy/" target="_blank" rel="noopener noreferrer">GeoJS</a> y <a href="https://www.paypal.com/gt/legalhub/paypal/privacy-full" target="_blank" rel="noopener noreferrer">PayPal</a>.</li></ul>
                    </section>

                    <section class="policy-section" id="pol-minors">
                        <h4><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="5" r="2"/><path d="M12 7v6"/><path d="m12 9-5 2M12 9l5 2"/><path d="m12 13-3 7M12 13l3 7"/></svg>14. Menores de edad</h4>
                        <p>El registro de cuentas admite edades declaradas desde 13 años. Esta edad mínima técnica no equivale a capacidad contractual legal. Los menores de 18 años requieren supervisión y, cuando corresponda, autorización de su representante legal. No deben contratar servicios pagados sin capacidad o autorización exigida por ley.</p><ul><li>No se solicita ubicación regional de registro a menores. La personalización publicitaria y la analítica opcional están reservadas a adultos elegibles.</li><li>La edad declarada no se verifica documentalmente. El servicio no debe diseñarse ni promocionarse para menores de 13 años sin las medidas legales y técnicas correspondientes.</li><li>Las rutinas, gastos y recompensas deben ajustarse a la protección integral del menor. Si se detecta una cuenta que incumple la edad mínima, debe gestionarse con su representante y conforme a la ley.</li><li>Los anuncios generales deben ser adecuados a la audiencia; no se debe confiar únicamente en la edad declarada para cumplir las reglas de protección infantil.</li></ul>
                    </section>

                    <section class="policy-section" id="pol-rights">
                        <h4><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 6h7M15 6h5"/><circle cx="13" cy="6" r="2"/><path d="M4 12h3M11 12h9"/><circle cx="9" cy="12" r="2"/><path d="M4 18h10M18 18h2"/><circle cx="16" cy="18" r="2"/></svg>15. Control, corrección y eliminación de datos</h4>
                        <p>Puedes corregir los datos mediante las funciones disponibles y solicitar acceso, rectificación, eliminación, limitación u oposición cuando corresponda por ley. La retirada de un consentimiento opcional no afecta retroactivamente al tratamiento previo lícito.</p><ul><li>En el perfil puedes editar los campos habilitados e iniciar la eliminación de cuenta; en estas políticas puedes acceder a las preferencias de datos publicitarios y revocar permisos opcionales.</li><li>Los datos no editables desde la interfaz, las copias remotas y las solicitudes de otros derechos requieren atención del responsable. No se debe prometer una función de exportación que no esté disponible.</li><li>La verificación de identidad debe ser proporcional; nunca envíes contraseñas ni números completos de tarjeta para solicitar derechos.</li><li>La eliminación de cuenta y la cancelación de una suscripción son procedimientos distintos. Las obligaciones legales de conservación pueden impedir eliminar inmediatamente ciertos registros.</li></ul>
                    </section>

                    <section class="policy-section policy-danger" id="pol-liability">
                        <h4><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 3 2.8 20h18.4L12 3Z"/><path d="M12 9v5"/><circle cx="12" cy="17" r=".8" fill="currentColor" stroke="none"/></svg>16. Limitación de responsabilidad</h4>
                        <p>TaskFlow no garantiza resultados personales ni disponibilidad ininterrumpida. Las decisiones de salud, consumo, estudio y finanzas corresponden al usuario. Las limitaciones siguientes se aplican únicamente en la medida permitida por la ley.</p><ul><li>El servicio puede presentar fallos, retrasos o incompatibilidades. Las notificaciones y estadísticas no sustituyen obligaciones legales, médicas ni profesionales.</li><li>No se excluye responsabilidad por dolo, culpa grave cuando corresponda, incumplimientos imputables, daños legalmente indemnizables ni derechos irrenunciables del consumidor.</li><li>Una falla de terceros no libera automáticamente al proveedor de sus responsabilidades propias. No se renuncia a reclamar, recibir reparaciones o acudir a autoridades competentes.</li></ul>
                    </section>

                    <section class="policy-section" id="pol-changes">
                        <h4><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 8V4h4"/><path d="M5.5 5.5A8 8 0 1 1 4 14"/></svg>17. Actualizaciones y cambios de políticas</h4>
                        <p>Las políticas se identifican mediante fecha y versión. Los cambios materiales se deben comunicar antes de aplicarlos cuando corresponda, con nueva aceptación de condiciones y nuevo consentimiento separado si cambia una finalidad opcional.</p><ul><li>Los cambios no pueden eliminar retroactivamente derechos adquiridos ni imponer cobros sin la autorización exigida.</li><li>Puedes rechazar las nuevas condiciones. Las obligaciones ya contraídas, los derechos legales y la gestión de datos o cancelaciones siguen sujetos a la ley.</li><li>La aceptación se registra actualmente en el almacenamiento de este dispositivo mediante la versión vigente. No equivale por sí sola a una firma electrónica avanzada ni a un registro central verificable por cuenta.</li></ul>
                    </section>

                    <section class="policy-section" id="pol-law">
                        <h4><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 3v18M7 6h10M4 8l-3 6h6L4 8ZM20 8l-3 6h6l-3-6Z"/><path d="M7 21h10"/></svg>18. Marco jurídico y transparencia</h4>
                        <p>Para servicios ofrecidos en Guatemala son relevantes, entre otras normas, la Ley de Protección al Consumidor y Usuario (Decreto 6-2003), la Ley para el Reconocimiento de las Comunicaciones y Firmas Electrónicas (Decreto 47-2008), la Ley de Protección Integral de la Niñez y Adolescencia (Decreto 27-2003) y las normas de propiedad intelectual aplicables.</p><p>Las condiciones se interpretarán respetando las normas imperativas y derechos del consumidor. Cuando corresponda, los contratos de adhesión deben presentarse a DIACO para aprobación y registro. No se afirma que estas condiciones ya cuenten con esa aprobación. En otros países prevalecerán también las protecciones obligatorias aplicables. No se impone un foro exclusivo que prive al usuario de sus derechos.</p>
                    </section>

                    <section class="policy-section" id="pol-contact">
                        <h4><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8" cy="10" r="2"/><path d="M5.5 15c.6-1.8 1.5-2.7 2.5-2.7s1.9.9 2.5 2.7M13 9h5M13 12h5M13 15h3"/></svg>19. Responsable y contacto</h4>
                        <p><strong>Responsable:</strong> TaskFlow es el nombre del servicio. La identificación legal del proveedor, domicilio y canal privado de atención deben confirmarse antes de la publicación comercial definitiva. Este documento no acredita una sociedad inscrita ni autorización de DIACO.</p><p>Para reclamaciones de consumo en Guatemala está disponible la <a href="https://diaco.gob.gt/tramite-de-queja/" target="_blank" rel="noopener noreferrer">Dirección de Atención y Asistencia al Consumidor (DIACO)</a>. Si la compra se realizó mediante una plataforma de pagos, conserva también el comprobante y utiliza sus mecanismos de atención cuando proceda. No publiques contraseñas ni información privada en canales públicos.</p>
                    </section>
                    <section class="policy-section" id="pol-ads-topics">
                        <h4>20. Publicidad en TaskFlow</h4>
                        <p>TaskFlow puede mostrar anuncios generales en el plan gratuito. La personalización requiere una autorización expresa independiente y elegibilidad adulta. Puede utilizar edad declarada, zona aproximada de la conexión e intereses derivados de clics publicitarios confirmados. No utiliza tareas, hábitos, notas, presupuesto ni coordenadas del reloj para este perfilado.</p>
                        <p>Las categorías de interés sin actividad reciente dejan de utilizarse después de 90 días según el diseño actual. <strong>Analítica de actividad opcional.</strong> La medición de minutos activos y sesiones visibles es opcional y requiere una autorización separada; sus registros diarios tienen una conservación prevista de 90 días. La zona de residencia general para estadísticas requiere otra autorización y puede precargarse desde el registro solo cuando el usuario la autoriza y confirma.</p>
                        <p>Los anunciantes reciben métricas agregadas de campaña y no deben acceder a perfiles individuales. Los grupos demográficos internos se limitan a personal autorizado y se muestran desde cinco personas según el diseño actual. La agregación no constituye una garantía absoluta de anonimato.</p>
                        <p>Desde estas políticas puedes acceder a las autorizaciones de actividad y zona, corregirlas o retirarlas. La personalización se gestiona por separado mediante los controles disponibles de la cuenta. Los permisos opcionales no se conceden por aceptar estos términos. <button type="button" data-tf207-privacy style="display:inline-block;padding:10px 14px;margin:8px 0;border:1px solid #3c819b;border-radius:12px;background:#12334e;color:#d8f4ff;font-weight:700;cursor:pointer">Preferencias de datos</button></p>
                    </section>
                    <section class="policy-section" id="pol-membership">
                        <h4>21. Membresía Sin anuncios</h4>
                        <p>La membresía Sin anuncios elimina publicidad mientras esté activa y confirmada. No modifica las reglas de progreso ni garantiza resultados personales. Solo se contrata cuando existe una oferta y un medio de pago efectivamente habilitados.</p>
                        <p>Antes de autorizar el pago, revisa precio total, moneda, periodicidad, impuestos aplicables, renovación, duración y fecha de inicio. No se anuncia una prueba gratuita de siete días a menos que el plan real la admita y se muestre en el proceso de contratación.</p>
                        <p>PayPal puede gestionar el pago y las renovaciones en los canales habilitados. TaskFlow conserva referencias y estados necesarios para verificar el derecho de acceso. La información de tarjeta se proporciona al procesador. No se reconocen operaciones de prueba como pagos reales.</p>
                        <p>En la sección Sin anuncios puedes consultar y gestionar la renovación cuando esté disponible. Cancelar evita cobros futuros una vez confirmado; conserva el acceso hasta la expiración del período válido, salvo reembolso, reversión u otra causa legal. Consulta las condiciones de cancelación y reembolso de las secciones siguientes.</p>
                    </section>

                    <section class="policy-section" id="pol-payments">
                        <h4>22. Pagos, precios y facturación</h4>
                        <p>Las compras deben mostrar su precio, divisa, características, periodicidad y condiciones antes de confirmar. No se deben activar cobros por aceptar las políticas generales. Los precios y promociones aplicables son los de la oferta confirmada, no los de capturas o mensajes antiguos.</p>
                        <p>Conserva el comprobante de pago y verifica el estado de tu compra. Los impuestos, comisiones y conversiones de moneda deben informarse cuando proceda. Si la aplicación se distribuye por una tienda de aplicaciones, se utilizará el sistema de facturación que corresponda según sus reglas y las excepciones autorizadas.</p>
                    </section>
                    <section class="policy-section" id="pol-refunds">
                        <h4>23. Cancelación, retracto y reembolsos</h4>
                        <p>Cancelar una renovación no equivale a pedir un reembolso. Puedes solicitar revisión de cobros duplicados, no autorizados, prestaciones no entregadas o errores, además de ejercer los derechos reconocidos por ley.</p>
                        <p>Cuando proceda el derecho de retracto del artículo 51 del Decreto 6-2003, se respetará el plazo legal de cinco días hábiles y sus condiciones. No se establece una regla general de no devolución ni se limita el derecho a reclamar ante DIACO, el procesador o la autoridad competente.</p>
                        <p>Las solicitudes deben evaluarse según la transacción, el servicio utilizado, el canal de compra y la normativa aplicable. El medio de pago original se utilizará para la devolución cuando sea posible y procedente.</p>
                    </section>
                    <section class="policy-section" id="pol-advertisers">
                        <h4>24. Condiciones de publicidad y anunciantes</h4>
                        <p>TaskFlow ADS es el sistema de gestión de campañas. Una campaña está sujeta a revisión y no adquiere derecho a publicarse solo por enviarla o realizar un pago. Deben informarse presupuesto, vigencia, formatos, criterios de entrega y reglas de cobro antes de contratar.</p><ul><li>El anunciante debe tener derechos sobre imágenes, música, marcas y afirmaciones del anuncio; ofrecer información verificable y cumplir las leyes y condiciones aplicables.</li><li>Se prohíben fraudes, suplantación, malware, publicidad engañosa, discriminación ilícita, explotación de menores y productos o servicios prohibidos. No se permite segmentar con datos privados de usuarios ni intentar reidentificar estadísticas.</li><li>Las métricas pueden estar sujetas a validación, deduplicación o corrección de actividad inválida. No se garantiza un número de ventas, conversiones ni rentabilidad.</li><li>La revisión, suspensión o rechazo de campañas debe basarse en causas justificadas. Los saldos y pagos se resolverán conforme a las condiciones de la campaña y los derechos legales; no se presume confiscación automática.</li></ul>
                    </section>
                    <section class="policy-section" id="pol-retention">
                        <h4>25. Conservación y eliminación de información</h4>
                        <p>Los datos de cuenta y progreso se conservan mientras resulten necesarios para prestar el servicio o cumplir obligaciones legales. Los datos locales pueden persistir hasta su eliminación o hasta que se complete una operación pendiente.</p>
                        <p>La analítica diaria opcional tiene un período previsto de 90 días y los intereses publicitarios inactivos dejan de utilizarse tras 90 días. Los plazos de respaldos, registros de seguridad, facturación y terceros deben ajustarse a sus finalidades y obligaciones aplicables; no se afirma que todos esos registros se borren a la vez.</p>
                        <p>El perfil permite iniciar la eliminación de la cuenta con contraseña y confirmación. Esta acción no debe interpretarse como garantía de borrado instantáneo de todos los sistemas vinculados. La limpieza de datos publicitarios, copias y obligaciones de facturación requiere verificación separada.</p>
                    </section>
                    <section class="policy-section" id="pol-security-incidents">
                        <h4>26. Incidentes y vulnerabilidades</h4>
                        <p>El responsable debe evaluar incidentes de seguridad, limitar sus efectos, conservar evidencia necesaria, corregir vulnerabilidades y realizar las comunicaciones a usuarios o autoridades que exija la normativa aplicable.</p>
                        <p>Las pruebas de seguridad se limitan a sistemas propios o expresamente autorizados. No se permite acceder a cuentas ajenas, extraer datos, alterar registros sin autorización o divulgar información privada. Comunica fallos de manera responsable por un canal privado verificado.</p>
                    </section>
                    <section class="policy-section" id="pol-acceptable-use">
                        <h4>27. Uso aceptable y suspensión</h4>
                        <p>No se permite suplantación, acoso, spam, manipulación fraudulenta de métricas, accesos no autorizados, distribución de software malicioso ni interferencia deliberada con el servicio.</p>
                        <p>Las restricciones de acceso deben ser proporcionales y estar justificadas por seguridad, infracción comprobada u obligación legal. Cuando sea posible y procedente, se informará el motivo y se permitirá solicitar revisión. Las medidas no implican pérdida automática de derechos económicos o de consumo.</p>
                    </section>
                    <section class="policy-section" id="pol-data-transfers">
                        <h4>28. Transferencias, proveedores y almacenamiento técnico</h4>
                        <p>Los servicios de infraestructura, autenticación, distribución y pagos pueden tratar datos fuera de Guatemala. La prestación debe limitar los datos transferidos a lo necesario y utilizar las garantías contractuales y legales aplicables.</p>
                        <p>El navegador o WebView utiliza almacenamiento local y caché para preferencias, sesión, aceptación y disponibilidad sin conexión. Las tecnologías opcionales de publicidad requieren los controles correspondientes. Borrar almacenamiento local puede cerrar la sesión o hacer perder datos pendientes.</p>
                    </section>
                    <section class="policy-section" id="pol-support">
                        <h4>29. Reclamaciones y solución de controversias</h4>
                        <p>Conserva la versión de las condiciones, fecha, descripción del problema y comprobantes pertinentes. Las reclamaciones de cuenta, privacidad, pagos o publicidad deberán tramitarse a través de un canal privado del responsable una vez identificado en estas políticas.</p>
                        <p>No se exige renunciar a acciones judiciales, administrativas ni mecanismos de protección del consumidor. En Guatemala puedes consultar el <a href="https://diaco.gob.gt/tramite-de-queja/" target="_blank" rel="noopener noreferrer">procedimiento de quejas de DIACO</a>. No se requiere publicar datos sensibles para presentar una reclamación.</p>
                    </section>
                    <section class="policy-section" id="pol-final">
                        <h4>30. Vigencia, transparencia y derechos irrenunciables</h4>
                        <p>Estas condiciones no sustituyen la ley ni autorizan prácticas contrarias a ella. Si una cláusula resulta inválida, se aplicarán las disposiciones legales correspondientes sin reducir los derechos del usuario.</p>
                        <p>No se declara certificación de seguridad absoluta, cumplimiento universal, registro mercantil, aprobación administrativa o licencia de terceros sin evidencia. La validez de una oferta específica depende de la identidad del proveedor, el canal de contratación y las condiciones que se comuniquen al usuario.</p>
                        <p>La aceptación general de las políticas no concede permisos opcionales de publicidad, ubicación del dispositivo ni autorización de pago. Los consentimientos específicos se gestionan por separado.</p>
                    </section>

                </div>
                <section class="policy-focus" id="policyFocus" aria-hidden="true">
                    <button class="policy-focus-back" id="policyFocusBack" type="button"><span aria-hidden="true">←</span><span>Volver al índice de políticas</span></button>
                    <div class="policy-focus-label" id="policyFocusLabel">Sección seleccionada</div>
                    <div class="policy-focus-content" id="policyFocusContent"></div>
                </section>
            </main>
        <div class="policy-page-bottom"><button id="policyPageCloseBottom" type="button"><svg class="policy-svg-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m5 12 4 4L19 6"/></svg>Entendido · Volver a TaskFlow</button></div>
    </section>`;

let acceptedInMemory = false;
function isAccepted() {
  if (acceptedInMemory) return true;
  try { return localStorage.getItem(STORAGE_KEY) === VERSION; } catch (_) { return false; }
}
function install() {
  window.__TF_POLICY_MARKUP = policyMarkup;
  try {
    for (const obsolete of ['taskflow_personalizacion_v160','tf_ads_geo_gt_grid_v1','tf_ads_geo_world_grid_v1']) {
      localStorage.removeItem(obsolete);
    }
    for (let index = localStorage.length - 1; index >= 0; index--) {
      const key = localStorage.key(index);
      if (key?.startsWith('taskflow_ads_preferences_v161:')) localStorage.removeItem(key);
    }
  } catch (_) {}
}
function requireAcceptance() {
  if (isAccepted()) return Promise.resolve();
  const gate = document.createElement('div');
  gate.id = 'tf161PolicyGate';
  gate.setAttribute('role', 'dialog');
  gate.setAttribute('aria-modal', 'true');
  gate.setAttribute('aria-labelledby', 'tf161PolicyTitle');
  gate.innerHTML = `
    <section class="tf161-onboarding-card">
      <header class="tf161-onboarding-head">
        <span class="tf161-onboarding-symbol" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 4 6v5c0 4 3 8 8 10 5-2 8-6 8-10V6l-8-3Z"/><path d="m8.5 12 2.5 2.5 4.5-5"/></svg></span>
        <div><h1 id="tf161PolicyTitle" tabindex="-1">Políticas de TaskFlow</h1><p>Lee y acepta las condiciones de uso para entrar. Los permisos opcionales y los pagos se autorizan por separado.</p></div>
      </header>
      <div class="tf161-policy-scroll" tabindex="0" aria-label="Texto de las políticas"></div>
      <footer class="tf161-onboarding-actions">
        <p role="status" hidden>Para entrar a TaskFlow, debes aceptar las políticas.</p>
        <button type="button" class="tf161-secondary">No acepto</button>
        <button type="button" class="tf161-primary">Aceptar y continuar</button>
      </footer>
    </section>`;
  const template = document.createElement('template');
  template.innerHTML = policyMarkup;
  gate.querySelector('.tf161-policy-scroll').append(
    ...template.content.querySelectorAll('.policy-section')
  );
  document.body.append(gate);
  gate.querySelector('h1').focus({preventScroll: true});
  return new Promise(resolve => {
    gate.querySelector('.tf161-secondary').addEventListener('click', () => {
      gate.querySelector('[role="status"]').hidden = false;
    });
    gate.querySelector('.tf161-primary').addEventListener('click', () => {
      acceptedInMemory = true;
      try { localStorage.setItem(STORAGE_KEY, VERSION); } catch (_) {}
      gate.remove();
      resolve();
    }, {once: true});
  });
}
window.TaskFlowPoliciesV161 = Object.freeze({requireAcceptance, isAccepted, install});
install();
})();
