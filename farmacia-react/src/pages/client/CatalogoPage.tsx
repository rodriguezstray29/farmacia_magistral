import { useEffect, useState } from "react";
import CatalogoProductos from "../../components/CatalogoProductos";
import { useCart } from "../../components/useCart";
import { useProductos } from "../../components/useProductos";
import { fetchCategories } from "../../api/catalog";
import type { Categoria } from "../../types/types";
import { normalizar } from "./utils";

// Muestra el catalogo con sus filtros.
export function CatalogoPage() {
  const { productos, cargando, error } = useProductos();
  const { agregar, cartError } = useCart();
  const [busqueda, setBusqueda] = useState("");
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState<number | null>(
    null,
  );
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [errorCategorias, setErrorCategorias] = useState("");

  useEffect(() => {
    let activo = true;
    fetchCategories()
      .then((data) => {
        if (activo) setCategorias(data);
      })
      .catch((err) => {
        if (activo) {
          setErrorCategorias(
            err instanceof Error ? err.message : "No se pudieron cargar las categorías.",
          );
        }
      });
    return () => {
      activo = false;
    };
  }, []);

  const productosActivos = productos.filter((producto) => producto.activo);
  const categoriasDisponibles = categorias.filter((categoria) => categoria.activo);
  const termino = normalizar(busqueda);
  const productosFiltrados = productosActivos.filter((producto) => {
    const textoProducto = normalizar(
      `${producto.nombre} ${producto.categoria}`,
    );
    return (
      (categoriaSeleccionada === null ||
        producto.categoriaId === categoriaSeleccionada) &&
      textoProducto.includes(termino)
    );
  });
  const categoriaActiva = categorias.find(
    (categoria) => categoria.id === categoriaSeleccionada,
  );

  return (
    <main className="standard-page container catalog-page">
      <div className="page-heading">
        <p className="eyebrow">Catálogo</p>
        <h1>Productos clasificados por categoría</h1>
        <p className="section-description">
          Consulta los productos activos de la farmacia organizados por su
          categoría farmacéutica.
        </p>
      </div>

      <label className="catalog-search">
        <span aria-hidden="true">🔍</span>
        <span className="sr-only">Buscar productos</span>
        <input
          type="search"
          value={busqueda}
          onChange={(event) => setBusqueda(event.target.value)}
          placeholder="Busca por nombre o categoría"
        />
      </label>

      {(error || errorCategorias || cartError) && (
        <p className="form-status" role="alert">
          {error || errorCategorias || cartError}
        </p>
      )}

      <div className="category-browser" id="categorias">
        <div className="category-browser-heading">
          <div>
            <p className="eyebrow">Categorías</p>
            <h3>Explora por categoría</h3>
          </div>
          <span>{categoriasDisponibles.length} disponibles</span>
        </div>
        <div className="category-filter" aria-label="Filtrar por categoría">
          <button
            type="button"
            aria-pressed={categoriaSeleccionada === null}
            onClick={() => setCategoriaSeleccionada(null)}
          >
            <span className="category-card-name">Todas las categorías</span>
            <span className="category-card-description">
              Mostrar todos los productos activos
            </span>
            <span className="category-card-count">
              {productosActivos.length} productos
            </span>
          </button>
          {categoriasDisponibles.map((categoria) => {
            const cantidad = productosActivos.filter(
              (producto) => producto.categoriaId === categoria.id,
            ).length;

            return (
              <button
                key={categoria.id}
                type="button"
                aria-pressed={categoriaSeleccionada === categoria.id}
                onClick={() => setCategoriaSeleccionada(categoria.id)}
              >
                <span className="category-card-name">{categoria.nombre}</span>
                <span className="category-card-description">
                  {categoria.descripcion}
                </span>
                <span className="category-card-count">
                  {cantidad} {cantidad === 1 ? "producto" : "productos"}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <section aria-labelledby="catalog-results-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Productos</p>
            <h2 id="catalog-results-title">
              {categoriaActiva && termino === ""
                ? categoriaActiva.nombre
                : termino !== ""
                  ? `Resultados para “${busqueda.trim()}”`
                  : "Productos disponibles"}
            </h2>
            <p className="section-description">
              {productosFiltrados.length}{" "}
              {productosFiltrados.length === 1
                ? "producto disponible"
                : "productos disponibles"}
            </p>
          </div>
        </div>
        {cargando ? (
          <p>Cargando productos...</p>
        ) : (
          <CatalogoProductos
            productos={productosFiltrados}
            onAgregarProducto={agregar}
          />
        )}
      </section>
    </main>
  );
}
