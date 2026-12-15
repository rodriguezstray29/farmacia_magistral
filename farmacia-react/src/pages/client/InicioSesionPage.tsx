import { useNavigate } from "react-router-dom";
import { InicioSesionCliente } from "../../components/InicioSesion";

// Muestra el inicio de sesion para clientes.
export function InicioSesionPage() {
  const navigate = useNavigate();
  return (
    <InicioSesionCliente onVolverCatalogo={() => navigate("/catalogo")} />
  );
}
