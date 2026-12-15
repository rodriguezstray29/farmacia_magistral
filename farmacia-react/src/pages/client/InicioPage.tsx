import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import CatalogoProductos from "../../components/CatalogoProductos";
import { useCart } from "../../components/useCart";
import { useProductos } from "../../components/useProductos";
import { fetchCategories } from "../../api/catalog";
import type { Categoria } from "../../types/types";
import { PromocionesCarrusel } from "./shared";

// Muestra la página principal de la tienda.
export function InicioPage() {
  const { productos, cargando } = useProductos();
  const { agregar } = useCart();
  const [categorias, setCategorias] = useState<Categoria[]>([]);

  useEffect(() => {
    let activo = true;
    fetchCategories()
      .then((data) => {
        if (activo) setCategorias(data);
      })
      .catch(() => {
        // El inicio puede mostrarse aunque falle la carga de categorías.
      });
    return () => {
      activo = false;
    };
  }, []);

  const productosActivos = productos.filter((producto) => producto.activo);
  const categoriasDisponibles = categorias.filter((categoria) => categoria.activo);
  const productosDestacados = [...productosActivos]
    .sort((productoA, productoB) => {
      if (productoA.esEsencial !== productoB.esEsencial) {
        return productoA.esEsencial ? -1 : 1;
      }
      return productoA.id - productoB.id;
    })
    .slice(0, 4);

  return (
    <main>
      <section className="hero" aria-labelledby="hero-title">
        <div className="container hero-inner">
          <div className="hero-content">
            <p className="eyebrow">Farmacia Magistral · Catálogo</p>
            <h1 id="hero-title">Encuentra el producto que necesitas.</h1>
            <p className="hero-copy">
              Explora el catálogo por nombre o categoría y
              consulta la información disponible de cada producto.
            </p>
            <div className="hero-actions">
              <Link className="button-primary" to="/catalogo">
                Explorar catálogo
              </Link>
              <Link className="hero-secondary-link" to="/catalogo#categorias">
                Ver categorías
              </Link>
            </div>
            <div className="hero-perks">
              <div>
                <strong>{productosActivos.length}</strong>
                <span>productos activos</span>
              </div>
              <div>
                <strong>{categoriasDisponibles.length}</strong>
                <span>categorías disponibles</span>
              </div>
              <div>
                <strong>Busca por</strong>
                <span>nombre o categoría</span>
              </div>
            </div>
          </div>
          <div className="hero-art">
            <div className="hero-art-orbit hero-art-orbit-outer" />
            <div className="hero-art-orbit hero-art-orbit-inner" />
            <div className="hero-summary" aria-label="Resumen del catálogo">
              <span className="hero-summary-label">Catálogo</span>
              <strong>{productosActivos.length}</strong>
              <span>productos activos</span>
              <small>Explora las categorías y consulta los detalles.</small>
            </div>
          </div>
        </div>
      </section>

      <section
        className="catalog-highlights container"
        aria-label="Información del catálogo"
      >
        <div className="catalog-highlight">
          <span className="catalog-highlight-value">{productosActivos.length}</span>
          <span>
            <strong>Productos activos</strong>
            <small>Datos desde la API</small>
          </span>
        </div>
        <div className="catalog-highlight">
          <span className="catalog-highlight-value">{categoriasDisponibles.length}</span>
          <span>
            <strong>Categorías disponibles</strong>
            <small>Con productos en el catálogo</small>
          </span>
        </div>
        <div className="catalog-highlight">
          <span className="catalog-highlight-word">Buscar</span>
          <span>
            <strong>Encuentra lo que buscas</strong>
            <small>Por nombre o categoría</small>
          </span>
        </div>
      </section>

      <div className="container">
        <PromocionesCarrusel />
      </div>

      <section
        className="product-section container"
        id="destacados"
        aria-labelledby="featured-title"
      >
        <div className="section-heading">
          <div>
            <p className="eyebrow">Destacados</p>
            <h2 id="featured-title">Medicamentos más relevantes</h2>
            <p className="section-description">
              Una selección de los medicamentos esenciales y de mayor referencia
              de la farmacia.
            </p>
          </div>
          <span className="product-count">
            {productosDestacados.length} destacados
          </span>
        </div>

        {cargando ? (
          <p>Cargando productos...</p>
        ) : (
          <CatalogoProductos
            productos={productosDestacados}
            onAgregarProducto={agregar}
          />
        )}

        <div className="featured-actions">
          <Link className="button-primary" to="/catalogo">
            Ver catálogo completo
          </Link>
        </div>
      </section>

      <section className="prescription-note container" id="recetas">
        <span className="note-icon" aria-hidden="true">ℹ</span>
        <div>
          <h2>Información importante</h2>
          <p>
            Los productos que requieran receta estarán sujetos a validación;
            consulta a un profesional de salud ante cualquier duda.
          </p>
        </div>
      </section>
    </main>
  );
}
