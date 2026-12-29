# Mi Quipu

Web para registrar gastos e ingresos. Cada persona entra con su cuenta de Google y sus datos quedan en una hoja de cálculo de su propio Drive. No hay servidor ni base de datos.

- `config.js`: id de cliente de Google (no es secreto).
- `google.js`: ingreso (redirección OAuth de Google, permiso `drive.file`) y lectura y escritura de la hoja.
- `app.js`: pantallas y registros. `minka.js`: la ronda. `ropero.js`, `llama.js`, `ropa-datos.js` y `arte/ropa/`: la ropa y el pelaje de la llama. `sonidos.js`: sonidos y melodía creados por el navegador, sin grabaciones. `logos.js` y `logos/`: logos de bancos (ln-dev7/logos-apps y activemerchant/payment_icons, MIT), marcas de sus dueños. `sw.js`: abre sin conexión.

Se publica con GitHub Pages desde la rama `main`. La letra es Figtree, con licencia OFL (`figtree-LICENSE.txt`).

- `arte/`: personajes animados. Imágenes hechas con IA en Canva y animadas por computadora; llevan esa nota en sus metadatos.
