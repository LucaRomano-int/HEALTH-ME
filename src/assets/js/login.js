// Referencias a elementos del DOM
const tabLogin = document.getElementById('tabLogin');
const tabRegister = document.getElementById('tabRegister');
const togglePill = document.getElementById('togglePill');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const authTitle = document.getElementById('authTitle');
const authSubtitle = document.getElementById('authSubtitle');

// Ruta desde la raíz del sitio: sirve con cualquier puerto o host (localhost, 127.0.0.1, Azure...).
const API_URL = "/health-me_backend-php";

// Token de invitación guardado por invitacion.html (solo se usa si tiene el formato esperado: 64 caracteres hexadecimales)
function tokenInvitacionGuardado() {
  try {
    const t = sessionStorage.getItem('hm_invitacion_token');
    return t && /^[0-9a-fA-F]{64}$/.test(t) ? t : null;
  } catch (_) {
    return null;
  }
}

// Si la persona llegó desde un enlace de invitación: rol "acompañante" preseleccionado y una línea de ayuda
function preseleccionarRolPorInvitacion() {
  if (!tokenInvitacionGuardado()) return;
  const radio = document.getElementById('regRolAcompanante');
  const ayuda = document.getElementById('regInvitacionAyuda');
  if (radio) radio.checked = true;
  if (ayuda) ayuda.hidden = false;
}
preseleccionarRolPorInvitacion();

tabLogin.addEventListener('click', () => {
  if (tabLogin.classList.contains('active') != true) {
    tabLogin.classList.add('active');
    tabRegister.classList.remove('active');
    togglePill.style.transform = 'translateX(0%)';
    
    loginForm.classList.add('active');
    registerForm.classList.remove('active');

    authTitle.textContent = 'Bienvenido a HealthMe';
    authSubtitle.textContent = 'Ingrese sus credenciales para acceder al sistema de gestión de salud.';
  }
});

tabRegister.addEventListener('click', () => {
  if (tabRegister.classList.contains('active') != true) {
    tabRegister.classList.add('active');
    tabLogin.classList.remove('active');
    togglePill.style.transform = 'translateX(100%)';

    registerForm.classList.add('active');
    loginForm.classList.remove('active');

    authTitle.textContent = 'Crea tu cuenta';
    authSubtitle.textContent = 'Regístrate para comenzar a gestionar tu información de salud.';
  }
});

// Llegar con ?modo=registro (desde la invitación) abre directamente la pestaña de crear cuenta
if (new URLSearchParams(window.location.search).get('modo') === 'registro') {
  tabRegister.click();
}

document.querySelectorAll('.toggle-password').forEach(button => {
  button.addEventListener('click', () => {
    const targetId = button.getAttribute('data-target');
    const input = document.getElementById(targetId);
    const isPassword = input.getAttribute('type') === 'password';
    input.setAttribute('type', isPassword ? 'text' : 'password');
    button.textContent = isPassword ? 'Ocultar' : 'Ver';
  });
});

// Envía el formulario de inicio de sesión a su endpoint PHP (Versión limpia y única)
loginForm.addEventListener('submit', (e) => {
  e.preventDefault();

  const formData = new FormData(loginForm);
  const datos = Object.fromEntries(formData.entries());

  fetch(`${API_URL}/api/login_usuario.php`, {
    method: 'POST',
    credentials: 'include', // Vital para que la cookie de sesión viaje entre dominios
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest'
    },
    body: JSON.stringify(datos)
  })
    .then((respuesta) => respuesta.json())
    .then((datosRespuesta) => {
      if (datosRespuesta.ok) {
        hmToast('¡Inicio de sesión exitoso!', 'ok', 1500);
        setTimeout(() => {
          // Si venía de un enlace de invitación y va al panel de usuario, vuelve a la página de la invitación
          const tokenInvitacion = tokenInvitacionGuardado();
          if (tokenInvitacion && datosRespuesta.destino === 'user.php') {
            window.location.href = `/health-me_frontend/src/views/invitacion.html?t=${encodeURIComponent(tokenInvitacion)}`;
          } else {
            window.location.href = `${API_URL}/${datosRespuesta.destino}`;
          }
        }, 900);
      } else {
        hmToast(datosRespuesta.mensaje || 'No pudimos iniciar sesión. Intenta nuevamente.', 'error');
      }
    })
    .catch((error) => {
      console.error('Error de conexión:', error);
      hmToast('No pudimos conectar con el servidor. Intenta nuevamente.', 'error');
    });
});

registerForm.addEventListener('submit', (e) => {
  e.preventDefault();

  fetch(`${API_URL}/api/registrar_usuario.php`, {
    method: 'POST',
    credentials: 'include', // <--- ¡Vital para peticiones cruzadas!
    headers: {
      'X-Requested-With': 'XMLHttpRequest'
    },
    body: new FormData(registerForm)
  })
    .then((respuesta) => respuesta.json())
        .then((datos) => {
      if (datos.ok) {
        hmToast('¡Cuenta creada con éxito! Ya puedes iniciar sesión.', 'ok');
        registerForm.reset();
        preseleccionarRolPorInvitacion();
        // Pasa a la pestaña de inicio de sesión; al entrar, el flujo vuelve solo al enlace de invitación
        tabLogin.click();
      } else {
        hmToast(datos.mensaje || 'No pudimos crear la cuenta. Intenta nuevamente.', 'error');
      }
    })
    .catch(() => {
      hmToast('No pudimos conectar con el servidor. Intenta nuevamente.', 'error');
    });
});

// Validación para controlar el menú desplegable en dispositivos móviles y zoom
const menuToggle = document.getElementById('menu-toggle');
const navLinks = document.getElementById('nav-links');

if (menuToggle != null && navLinks != null) {
  menuToggle.addEventListener('click', () => {
    navLinks.classList.toggle('nav-active');
  });

  // Comentario: Cierra el menú automáticamente al hacer clic en alguna opción
  const links = navLinks.querySelectorAll('.nav-link');
  links.forEach(link => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('nav-active');
    });
  });
}
