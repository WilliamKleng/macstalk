# Mac's Talk — Instituto de Inglés Online 100%

Sitio web oficial de **Mac's Talk Institute**, un instituto de inglés 100% online con clases en vivo y personalizadas para jóvenes y adultos.

## Cursos

- 💬 Conversación & Fluidez
- 🎓 Exámenes Internacionales (IELTS, Cambridge)
- 👨🏼 Jóvenes y Adultos
- ✈️ Viajes & Lifestyle
- 🤝 Entrevistas Laborales
- 📚 Clases Particulares

## Modalidades

- **1:1 Personal** — Clases individuales a tu ritmo
- **Grupos Reducidos** — De 3 a 8 personas
- **Plan Intensivo** — 4 clases semanales de inmersión

## Tecnologías

- HTML5, CSS3, JavaScript (vanilla) — sin build ni dependencias
- Formulario con [Formspree](https://formspree.io)
- Calendario con [Calendly](https://calendly.com)
- Hosting: próximamente en [macstalkinstituto.com.ar](https://macstalkinstituto.com.ar)

## Estructura

```
index.html            Landing principal
privacidad.html       Política de privacidad
favicon.ico           En la raíz: los navegadores lo piden como /favicon.ico
robots.txt            Debe vivir en la raíz por especificación
sitemap.xml           Referenciado por URL absoluta desde robots.txt
vercel.json           Cabeceras de seguridad y política de caché
assets/
  css/styles.css
  js/main.js
  img/
    brand/            Logo
    icons/            Banderas y otros íconos sueltos
    team/             Fotos de las docentes
```

## Desarrollo

No hay build: son archivos estáticos. Para verlo local hace falta un servidor
(abrirlo con `file://` rompe las rutas relativas y el formulario):

```bash
python -m http.server 5500
```

Y entrar a `http://localhost:5500`.

Al reemplazar una imagen conviene **renombrarla**: `assets/img/` se sirve con
caché de un año e `immutable`, así que un archivo con el mismo nombre puede
seguir mostrándose viejo en los navegadores que ya lo tenían.

## Contacto

- 📧 macstalkinstitute@gmail.com
- 💬 WhatsApp: +54 3455 461946
- 📷 Instagram: [@macs.talk](https://www.instagram.com/macs.talk)

