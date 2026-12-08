// Recuperar contraseña en 2 pasos: 1) se pide el código por mail  2) se ingresa el código + la nueva contraseña
const formPedir = document.getElementById("formPedir");
const formNueva = document.getElementById("formNueva");
const msg = document.getElementById("msg");
const textoPaso = document.getElementById("textoPaso");

// Ruta desde la raíz del sitio: sirve con cualquier puerto o host.
const API_URL = "/health-me_backend-php";

function mostrarPaso(paso) {
  formPedir.classList.toggle("active", paso === 1);
  formNueva.classList.toggle("active", paso === 2);
  if (textoPaso) {
    textoPaso.textContent = paso === 1
      ? "Ingrese su correo electrónico y le enviaremos un código de 6 dígitos para restablecer su contraseña."
      : "Ingrese el código de 6 dígitos que enviamos a su correo y elija su nueva contraseña.";
  }
  msg.textContent = "";
}

function enviar(form, url, onOk) {
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const boton = form.querySelector('button[type="submit"]');
    if (boton) boton.disabled = true; // evita pedidos duplicados mientras se procesa
    fetch(url, {
      method: "POST",
      credentials: 'include',
      headers: {
        'X-Requested-With': 'XMLHttpRequest' // Necesario para pasar la validación requerirAjax()
      },
      body: new FormData(form)
    })
      .then((r) => r.json())
      .then((d) => {
        msg.textContent =
          d.mensaje || (d.ok ? "Listo." : "Ocurrió un error.");
        if (d.ok && onOk) onOk(d);
      })
      .catch(() => {
        msg.textContent = "No pudimos conectar con el servidor.";
      })
      .finally(() => {
        if (boton) boton.disabled = false;
      });
  });
}

// Paso 1: pedir el código
enviar(formPedir, `${API_URL}/api/solicitar_recuperacion.php`, (d) => {
  const mensaje = d.mensaje;
  document.getElementById("emailConfirmado").value = formPedir.elements["email"].value.trim();
  mostrarPaso(2);
  msg.textContent = mensaje;
  document.getElementById("codigo").focus();
});

// Paso 2: código + nueva contraseña
enviar(formNueva, `${API_URL}/api/reestablecer_password.php`, () => {
  msg.textContent = "Contraseña actualizada. Ya puedes iniciar sesión.";
  setTimeout(() => (location.href = "login.html"), 2000);
});

document.getElementById("volverPedir").addEventListener("click", (e) => {
  e.preventDefault();
  mostrarPaso(1);
});

// Validación para controlar el menú desplegable en dispositivos móviles y zoom
const menuToggle = document.getElementById('menu-toggle');
const navLinks = document.getElementById('nav-links');

if (menuToggle != null && navLinks != null) {
  menuToggle.addEventListener('click', () => {
    navLinks.classList.toggle('nav-active');
  });

  const links = navLinks.querySelectorAll('.nav-link');
  links.forEach(link => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('nav-active');
    });
  });
}