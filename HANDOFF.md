# HANDOFF · hyvento-feria

## Dónde estamos

Rama `dev`. Arranca la construcción del constructor de ideas de software según el plan v3 (`.wigi/plan/plan.md`, §16 prevalece). Fase A (base) en curso.

## Lo que sigue

Ejecutar las olas del plan en orden (`.wigi/plan/tareas.json`), con las compuertas H1 (recorrido mínimo) y H2 (producto completo). La apertura a producción (P1–P12) es de Juan, después de H2.

## Supuestos vigentes

1. Nadie construye sin cuenta verificada. La landing es pública y no interactiva.
2. Código en inglés; interfaz, documentación y commits en español; literales de dominio en español.
3. Las cuentas en la nube son de Hyvento o personales, no de Wigilabs.
4. Se despliega en Vercel como sitio estático, sin funciones de servidor.
5. Un proyecto tiene hasta 8 pantallas; 40 bloques por pantalla; 600 caracteres por texto; 200 000 bytes por documento; 20 proyectos por usuario.
6. La cotización es simbólica en eurodólares; el Personalizado figura como «A cotizar».
7. En el constructor las imágenes son tramas grabadas: sin fotos remotas ni subida de archivos.
8. La salida hacia Hyvento es WhatsApp con el resumen y el identificador completo del proyecto.
9. El remitente de correo es un subdominio de `hyvento.co`; el dominio de la app está por definir.
10. La verificación del correo depende de que «Confirm email» esté activo (configuración obligatoria).
11. Entre la landing y la app se navega con recarga de documento.
12. El texto legal de privacidad lo aporta Hyvento; hasta entonces el registro de producción sigue cerrado.

## Deuda conocida

- El repositorio es de un compañero (`MrxHuaang/hyvento-feria`); el editor público heredado (`Studio.tsx` y compañía) se retira según T45 solo con su confirmación.
- No hay CI obligatorio para mezclar: decisión de Juan y del dueño del repositorio.
