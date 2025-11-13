import React, { useEffect, useState } from "react"
import { jwtDecode } from "jwt-decode"
import "./App.css"
import { ToastContainer, toast } from "react-toastify"
import "react-toastify/dist/ReactToastify.css"

function App() {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(localStorage.getItem("authToken") || null)
  const [tokenStatus, setTokenStatus] = useState(null)
  const API_URL = "http://ec2-13-217-71-142.compute-1.amazonaws.com:8081"

  /* 
    Esta función permite verificar que el token siga siendo válido. Para esto se consulta con el endpoint /v1/auth/validate que puede retornar 
    un 200 o un 401 segun corresponda. Esto se puede verificar en el network de la consola en el request "validate".
    Se debe utilizar previo a cualquier request a un endpoint y, en caso de no ser válido, utilizar el handleLogin nuevamente para generar un nuevo token.
  */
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

  useEffect(() => {
    const validateAuth = async () => {
      // Si existe un token almacenado en el localStorage por un inicio de sesión previo, se debe verificar su validez con la función validateToken
      if (token) {
        const { success } = await validateToken(token)
        if (success) {
          try {
            // Si es válido, ya está listo para utilizarse, ya sea para enviarlo a un endpoint o para acceder a sus datos a través de una decodificación
            const decoded = jwtDecode(token)
            setUser(decoded)
          } catch (e) {
            console.error("Error decodificando JWT:", e)
          }
        } else {
          // Cuando un token no es válido, se debe generar uno nuevo. Para esto, se vuelve a invocar el handleLogin para reutilizar la ventana de login.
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
          }, [5000])
        }
      }
    }
    validateAuth()
  }, [])

  /*
    Este useEffect es el que controla si hubo un evento/mensaje generado por una ventana externa. Evalua la url de origen y si es valida
    accede al mensaje recibido por nuestro login, siendo en este caso el token. Seguido a esto lo guarda en el localStorage para futuras cargas.
  */
  useEffect(() => {
    const handleMessage = (event) => {
      if (event.origin !== "http://ec2-44-217-132-156.compute-1.amazonaws.com") return
      const { token: receivedToken } = event.data
      if (receivedToken) {
        console.log("✅ Token recibido:", receivedToken)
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

  /*
   El handleLogin levanta una ventana externa con nuestro login. Una vez que se hace el login, la ventana se cierra y redirige a la URL que se le especifique.
   Actualmente la URL de redirección es la ventana desde donde se invocó, pero esto lo pueden modificar a su gusto para que los lleve a donde corresponda.
   */
  const handleLogin = () => {
    // URL de redirección, actualmente origen de donde se invoca la ventana (Se puede modificar a gusto)
    const redirectUrl = window.location.origin
    const loginUrl = `http://ec2-44-217-132-156.compute-1.amazonaws.com/auth?redirectUrl=${encodeURIComponent(redirectUrl)}`
    window.open(loginUrl, "LoginPopup", "width=600,height=700")
  }

  // Permite desloguearse eliminando del localStorage el token almacenado
  const handleLogout = () => {
    localStorage.removeItem("authToken")
    setUser(null)
    setToken(null)
    setTokenStatus(null)
  }

  return (
    <main>
      <div className="main-wrapper">
        {/* LOGIN */}
        <div className="simple-container login-container">
          <div className="content">
            {user ? (
              <>
                <h2>Bienvenido 👋</h2>
                <p className="email">{user?.email || "Usuario"}</p>
                <p className="session-text">Tu sesión está activa.</p>
                <button className="logout-btn" onClick={handleLogout}>
                  Cerrar sesión
                </button>
              </>
            ) : (
              <>
                <h2>Iniciar sesión</h2>
                <p>Accedé a tu cuenta para continuar.</p>
                <button className="login-btn" onClick={handleLogin}>
                  Iniciar sesión
                </button>
              </>
            )}
          </div>
        </div>

        {/* TOKEN */}
        <div className="simple-container token-container">
          <div className="content">
            <h2>Estado del Token</h2>
            {token ? (
              <>
                <p className="label">Token actual:</p>
                <textarea readOnly value={token} />
                <div className="status-box">
                  <span className="label">Status:</span>
                  <span
                    className={`status ${
                      tokenStatus === "valid"
                        ? "valid"
                        : tokenStatus === "invalid"
                        ? "invalid"
                        : "unknown"
                    }`}
                  >
                    {tokenStatus === "valid"
                      ? "Válido ✅"
                      : tokenStatus === "invalid"
                      ? "Inválido ❌"
                      : "Sin validar"}
                  </span>
                </div>
              </>
            ) : (
              <p className="no-token">No hay token almacenado.</p>
            )}
          </div>
        </div>
      </div>
      <ToastContainer />
    </main>
  )
}

export default App
