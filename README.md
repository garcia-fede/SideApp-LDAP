# 🔐 React Auth Example – Validación y manejo de JWT con Toastify

Este proyecto demuestra cómo manejar **autenticación con tokens JWT** en una aplicación React.  
Incluye validación automática y decodificación de tokens.

---

## 📦 Dependencias necesarias

Instalá las siguientes librerías en tu proyecto React:

```bash
npm install jwt-decode 

opcional
npm install react-toastify
```

Estas librerías permiten:
- `jwt-decode`: Decodificar el contenido del token JWT sin enviarlo al backend.
- `react-toastify`: Mostrar notificaciones visuales (toasts) de manera simple y elegante.

---

## 🧩 Estructura del código principal (`App.jsx`)

El componente principal se divide en secciones lógicas, cada una con una función específica.

---

### 1️⃣ Importaciones principales

```jsx
import React, { useEffect, useState } from "react"
import { jwtDecode } from "jwt-decode"
import { ToastContainer, toast } from "react-toastify"
import "react-toastify/dist/ReactToastify.css"
import "./App.css"
```

Se importan las dependencias de React, Toastify para notificaciones y `jwt-decode` para decodificar tokens JWT.

---

### 2️⃣ Estados y configuración inicial

```jsx
const [user, setUser] = useState(null)
const [token, setToken] = useState(localStorage.getItem("authToken") || null)
const [tokenStatus, setTokenStatus] = useState(null)
const API_URL = "http://ec2-13-217-71-142.compute-1.amazonaws.com:8081"
```

- `user`: almacena los datos decodificados del JWT.  
- `token`: contiene el JWT actual (persistido en `localStorage`).  
- `tokenStatus`: indica si el token es válido, inválido o no ha sido validado.  
- `API_URL`: URL base del backend de autenticación.

---

### 3️⃣ Función de validación del token

```jsx
const validateToken = async (tokenToValidate) => {
  try {
    const response = await fetch(`${API_URL}/v1/auth/validate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jwt_token: tokenToValidate }),
    })
    if (!response.ok) throw new Error("Token inválido")
    setTokenStatus("valid")
    return { success: true }
  } catch (error) {
    console.error("Error en validateToken:", error)
    setTokenStatus("invalid")
    return { success: false, error: error.message }
  }
}
```

Envía el token al backend para verificar si sigue siendo válido.  
Se debe utilizar previo a cualquier request a un endpoint y, en caso de no
ser válido, utilizar el handleLogin nuevamente para generar un nuevo token.

---

### 4️⃣ Validación inicial del token (`useEffect`)

```jsx
useEffect(() => {
  const validateAuth = async () => {
    if (token) {
      const { success } = await validateToken(token)
      if (success) {
        try {
          const decoded = jwtDecode(token)
          setUser(decoded)
        } catch (e) {
          console.error("Error decodificando JWT:", e)
        }
      } else {
        toast.info("⚠️ Tu sesión expiró. Se abrirá la ventana de login en unos segundos...", {
          position: "top-center",
          autoClose: 4000,
          hideProgressBar: false,
          closeOnClick: true,
          pauseOnHover: true,
          draggable: true,
          theme: "light",
        })
        setTimeout(() => {
          handleLogin()
        }, 5000)
      }
    }
  }
  validateAuth()
}, [])
```

Este bloque se ejecuta al cargar la aplicación.  
Si hay un token guardado, lo valida y, si es válido, lo decodifica para obtener los datos del usuario.  
Si no, muestra una notificación y redirige al login automáticamente.

---

### 5️⃣ Escucha de mensajes desde la ventana de login

```jsx
useEffect(() => {
  const handleMessage = (event) => {
    if (event.origin !== "http://ec2-44-217-132-156.compute-1.amazonaws.com") return
    const { token: receivedToken } = event.data
    if (receivedToken) {
      localStorage.setItem("authToken", receivedToken)
      setToken(receivedToken)
      validateToken(receivedToken)
      try {
        const decoded = jwtDecode(receivedToken)
        setUser(decoded)
      } catch (e) {
        console.error("Error decodificando JWT:", e)
      }
    }
  }

  window.addEventListener("message", handleMessage)
  return () => window.removeEventListener("message", handleMessage)
}, [])
```

Escucha mensajes provenientes del login externo (popup)  
y guarda el nuevo token recibido en el `localStorage`.

---

### 6️⃣ Funciones de login y logout

```jsx
const handleLogin = () => {
  const redirectUrl = window.location.origin
  const loginUrl = `http://ec2-44-217-132-156.compute-1.amazonaws.com/auth?redirectUrl=${encodeURIComponent(redirectUrl)}`
  window.open(loginUrl, "LoginPopup", "width=600,height=700")
}

const handleLogout = () => {
  localStorage.removeItem("authToken")
  setUser(null)
  setToken(null)
  setTokenStatus(null)
}
```

- `handleLogin()`: abre la ventana de autenticación externa y envía la URL de redirección. (Puede ser la misma que originó el popup o la que deseen)
- `handleLogout()`: borra el token del almacenamiento local y limpia el estado.

---

### 7️⃣ Render principal y componente Toastify (OPCIONAL)

```jsx
<ToastContainer />
```

Colocado dentro del `return`, este componente es necesario para que las notificaciones se muestren correctamente en pantalla.

---

## 🧠 Estructura del JWT decodificado

Cuando se ejecuta `jwtDecode(token)`, se obtiene un objeto con la siguiente estructura:

```json
{
    "sub": "fgarcia1",
    "aud": "ldap.com",
    "iss": "auth_server",
    "exp": 1763046441,
    "nbf": 1763046141,
    "iat": 1763046141,
    "jti": "dc965e91-e834-4ee8-9d2c-e00d82cf1bc2",
    "roles": [
        "super_admin_write",
        "super_admin_read"
    ],
    "azp": "fgarcia1",
    "email": "fdgtest@ldap.com",
    "scope": [],
    "typ": "access"
}
```

**Campos más relevantes:**
- `sub`: nombre de usuario.  
- `email`: correo asociado al usuario autenticado.  
- `roles`: lista de permisos o niveles de acceso.  
- `exp`: fecha de expiración del token (en formato UNIX).  
- `iss` / `aud`: identificadores del servidor emisor y público objetivo.  

Estos datos pueden usarse en el front-end para personalizar la UI o controlar permisos.

---

## 🚀 Flujo general de autenticación

1. El usuario abre la aplicación.  
2. Si hay un token guardado, se valida con el backend.  
3. Si el token es válido → se decodifica y se muestra la sesión activa.  
4. Si es inválido → se muestra un toast informativo y se abre el login.  
5. El login devuelve un nuevo token → se guarda y se decodifica automáticamente.

---
