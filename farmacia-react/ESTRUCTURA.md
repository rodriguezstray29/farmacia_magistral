# Guia simple del proyecto Farmacia React

Esta guia explica para que sirve cada parte principal del proyecto
`farmacia-react`.

## Como funciona la aplicacion

La aplicacion comienza asi:

```text
index.html
  -> src/main.tsx
  -> src/App.tsx
  -> paginas y componentes
  -> src/App.css y src/index.css
```

1. `index.html` contiene el elemento `<div id="root"></div>`.
2. `src/main.tsx` conecta React con ese elemento.
3. `src/main.tsx` carga `index.css`.
4. `src/App.tsx` carga `App.css`, configura los proveedores y las rutas.
5. Cada ruta muestra una pagina de `pages/`.

## Archivos principales

| Archivo | Para que sirve |
|---|---|
| `index.html` | Documento HTML principal. Contiene el contenedor donde React dibuja todo. |
| `src/main.tsx` | Punto de entrada de React. Importa `App.tsx` y `index.css`. |
| `src/App.tsx` | Define todas las rutas y envolturas principales. Importa `App.css`. |
| `src/App.css` | Contiene casi todo el diseño visual: tienda, login, carrito, cuenta y administrador. |
| `src/index.css` | Contiene estilos generales y todas las variables globales de color y tipografia. |

## Carpeta `src`

```text
src/
├── App.tsx
├── App.css
├── index.css
├── main.tsx
├── components/      Componentes reutilizables y layouts
├── contexts/        Memoria compartida de React
├── data/            Datos de demostracion
├── pages/           Paginas completas
└── types/           Formas o modelos de los datos
```

## Componentes

| Archivo | Que hace | De donde se importa |
|---|---|---|
| `components/ShopLayout.tsx` | Cabecera, menu, enlace a la cuenta, carrito y pie de la tienda. | `App.tsx` |
| `components/AdminLayout.tsx` | Barra lateral, barra superior y estructura del administrador. | `App.tsx` |
| `components/ProductoCard.tsx` | Muestra una tarjeta individual de producto. | `CatalogoProductos.tsx` |
| `components/CatalogoProductos.tsx` | Muestra varias tarjetas de productos y aplica el evento de agregar. | `pages/ShopPages.tsx` |
| `components/InicioSesion.tsx` | Formulario de inicio de sesion para tienda y administrador. | `pages/ShopPages.tsx` y `pages/AdminPages.tsx` |
| `components/AdminTable.tsx` | Tabla reutilizable usada por paginas de administracion. | `pages/AdminPages.tsx` |
| `components/RequireDemoRole.tsx` | Impide entrar a una pagina si el usuario no tiene el rol necesario. | `App.tsx` |

## Contextos y hooks

Los contextos guardan informacion que muchas partes deben compartir.

| Archivo | Funcion |
|---|---|
| `contexts/cartContext.ts` | Define el tipo y el contexto del carrito. |
| `components/CartContext.tsx` | Guarda los productos del carrito y las operaciones para agregarlos o eliminarlos. |
| `components/useCart.ts` | Permite a cualquier componente leer o modificar el carrito. |
| `contexts/productosContext.ts` | Define el contexto de los productos. |
| `components/ProductosProvider.tsx` | Guarda la lista de productos disponible. |
| `components/useProductos.ts` | Permite a las paginas consultar o modificar productos. |
| `contexts/demoAuthContext.ts` | Define los roles y datos de autenticacion demo. |
| `components/DemoAuthProvider.tsx` | Guarda el rol actual y el cierre de sesion. |
| `components/useDemoAuth.ts` | Permite consultar el rol o cerrar sesion desde otros componentes. |

Los contextos se activan en `App.tsx`:

```text
CartProvider
  -> ProductosProvider
    -> DemoAuthProvider
      -> BrowserRouter
```

## Paginas de la tienda

Cada pagina de cliente tiene su propio archivo dentro de
`src/pages/client/` y se conecta en `src/App.tsx`.

| Ruta | Exportacion usada | Para que sirve |
|---|---|---|
| `/` | `InicioPage` | Inicio, banner y productos destacados. |
| `/catalogo` | `CatalogoPage` | Buscador y categorias de productos. |
| `/login` | `InicioSesionPage` | Inicio de sesion del cliente. |
| `/registro` | `RegistroPage` | Registro del cliente. |
| `/recuperar-contrasena` | `RecuperarContrasenaPage` | Solicitud de recuperacion demo. |
| `/productos/:id` | `ProductoDetallePage` | Detalle de un producto. |
| `/carrito` | `CarritoPage` | Lista de productos agregados. |
| `/checkout` | `CheckoutPage` | Proceso final de compra demo. |
| `/cuenta` | `CuentaPage` | Resumen del usuario. |
| `/cuenta/direcciones` | `DireccionesPage` | Direcciones del usuario. |
| `/cuenta/pedidos` | `PedidosPage` | Lista de pedidos. |
| `/cuenta/puntos` | `PuntosPage` | Puntos del usuario. |
| `/cuenta/notificaciones` | `NotificacionesPage` | Avisos del usuario. |
| `/promociones` | `PromocionesPage` | Promociones disponibles. |
| `/pedidos/:codigo` | `PedidoDetallePage` | Seguimiento de un pedido. |

## Paginas del administrador

Cada pagina administrativa tiene su propio archivo dentro de
`src/pages/admin/`.

| Ruta | Exportacion usada | Para que sirve |
|---|---|---|
| `/admin/login` | `AdminLoginPage` | Entrada al panel administrativo. |
| `/admin` | `AdminDashboardPage` | Resumen y tarjetas principales. |
| `/admin/productos` | `AdminProductosPage` | Gestion demo de productos. |
| `/admin/categorias` | `AdminCategoriasPage` | Modulo demo de categorias. |
| `/admin/inventario` | `AdminInventarioPage` | Modulo demo de inventario y lotes. |
| `/admin/compras` | `AdminComprasPage` | Modulo demo de compras. |
| `/admin/pedidos` | `AdminPedidosPage` | Modulo demo de pedidos. |
| `/admin/delivery` | `AdminDeliveryPage` | Zonas disponibles para delivery. |
| `/admin/ventas` | `AdminVentasPage` | Modulo demo de ventas. |
| `/admin/clientes` | `AdminClientesPage` | Modulo demo de clientes. |
| `/admin/usuarios` | `AdminUsuariosPage` | Modulo demo de usuarios y roles. |
| `/admin/promociones` | `AdminPromocionesPage` | Modulo demo de promociones. |
| `/admin/notificaciones` | `AdminNotificacionesPage` | Modulo demo de notificaciones. |
| `/admin/reportes` | `ReportesPage` | Reportes demo. |

## Datos y tipos

| Archivo | Contenido |
|---|---|
| `data/productos.ts` | Productos iniciales mostrados en la tienda. |
| `data/categorias.ts` | Categorias disponibles. |
| `data/demoCredentials.ts` | Usuarios y roles usados en la demostracion. |
| `data/adminData.ts` | Datos utilizados por tablas y modulos administrativos. |
| `data/reportData.ts` | Datos utilizados por reportes. |
| `types/types.ts` | Tipos generales de productos y carrito. |
| `types/admin.ts` | Tipos utilizados por las tablas administrativas. |

## Orden del CSS

### `src/index.css`

Este archivo se carga primero desde `main.tsx`. Cambia aqui:

- Colores globales.
- Tipografia.
- Fondo general.
- Estilos base de `body`, `button`, `input` y enlaces de foco.
- La seleccion de texto.

Los colores principales estan dentro de `:root` al inicio del archivo.

Ejemplo:

```css
:root {
  --color-primary: #D90016;
  --color-secondary: #064B3B;
  --color-text-primary: #1a1a1a;
  --color-white: #FFFFFF;
}
```

Para cambiar el color principal de todo el proyecto, se modifica:

- `--color-primary`: botones principales, enlaces activos y detalles rojos.
- `--color-primary-hover`: estado al pasar el mouse sobre rojo.
- `--color-primary-soft`: fondos rojos claros.
- `--color-secondary`: verde usado por textos, fondos y elementos secundarios.
- `--color-secondary-soft`: fondo verde claro.
- `--color-text-primary`: texto principal.
- `--color-text`: texto normal.
- `--color-text-muted`: texto secundario.
- `--color-border`: bordes generales.

### `src/App.css`

Este archivo se importa desde `App.tsx` y contiene el diseño de las pantallas.

| Bloque aproximado | Estilos |
|---|---|
| Inicio y cabecera | `.store-topbar`, `.store-header`, `.brand`, `.main-nav` |
| Inicio principal | `.hero`, `.hero-art`, `.hero-summary`, `.catalog-highlights` |
| Productos | `.product-grid`, `.product-card`, `.product-visual`, `.product-footer` |
| Catalogo | `.catalog-page`, `.category-browser`, `.category-filter` |
| Login y registro | `.login-layout`, `.login-brand-panel`, `.login-form-panel`, `.login-card` |
| Carrito | `.cart-backdrop`, `.cart-panel`, `.cart-item`, `.cart-summary` |
| Paginas normales | `.standard-page`, `.page-heading`, `.surface-card`, `.form-card` |
| Cuenta y pedidos | `.account-grid`, `.account-orders`, `.order-detail`, `.order-timeline` |
| Administrador | `.admin-shell`, `.admin-sidebar`, `.admin-topbar`, `.admin-nav` |
| Tablas y reportes | `.admin-table`, `.report-grid`, `.report-card`, `.table-actions` |

La parte responsive esta al final de `App.css`. Las reglas buscan adaptarse
en pantallas pequenas usando `@media`.

## Imagenes

Las imagenes principales estan en `public/ImaginesDesign/`:

- `Logo.png`: logo usado en tienda y administracion.
- `Banner.png`: imagen principal de la tienda.
- `Banner2.png`: imagen secundaria o promocional.

`ShopLayout.tsx` y `AdminLayout.tsx` usan:

```tsx
const logoFarmacia = "/ImaginesDesign/Logo.png";
```

Si se reemplaza el archivo `Logo.png`, el logo cambia en ambos layouts.

## Cambios comunes

### Cambiar la marca

- Nombre visual: busca `Farmacias Magistral` en `ShopLayout.tsx`,
  `InicioSesion.tsx` y `AdminLayout.tsx`.
- Logo: reemplaza `public/ImaginesDesign/Logo.png`.
- Banner: reemplaza `public/ImaginesDesign/Banner.png`.

### Cambiar todos los colores

Edita las variables al inicio de `src/index.css`.

Para cambiar solo una seccion, busca su clase en `src/App.css`, por ejemplo:

- Inicio: `.hero`
- Producto: `.product-card`
- Login: `.login-card`
- Carrito: `.cart-panel`
- Administrador: `.admin-sidebar`

### Cambiar una pagina

1. Busca su ruta en `src/App.tsx`.
2. Cambia el contenido dentro del export correspondiente en
   `src/pages/ShopPages.tsx` o `src/pages/AdminPages.tsx`.
3. Si la pagina necesita un nuevo estilo, agregalo en `src/App.css`.
4. Si usa un color global, usa una variable de `src/index.css`.

### Cambiar productos

Edita `src/data/productos.ts`. El contexto `ProductosProvider.tsx` carga esos
datos y `CatalogoProductos.tsx` los muestra en tarjetas.

### Cambiar usuarios demo

Edita `src/data/demoCredentials.ts`. Los roles se gestionan por
`DemoAuthProvider.tsx` y se protegen con `RequireDemoRole.tsx`.

## Como agregar o cambiar datos

### Cambiar los usuarios y contraseñas de demostración

Los accesos demo se encuentran en
[demoCredentials.ts](/C:/Users/Jhoel/Desktop/Proyec/farmacia-react/src/data/demoCredentials.ts):

- `client.ci`: identificación usada por el cliente.
- `client.password`: contraseña del cliente.
- `administrator.username`: nombre de usuario del administrador.
- `administrator.password`: contraseña del administrador.

Ejemplo:

```ts
export const demoCredentials = {
  client: {
    ci: "12345678",
    password: "MiClaveCliente2026",
  },
  administrator: {
    username: "mi-admin",
    password: "MiClaveAdmin2026",
  },
} as const;
```

La pantalla compara estos datos en
[InicioSesion.tsx](/C:/Users/Jhoel/Desktop/Proyec/farmacia-react/src/components/InicioSesion.tsx).
El formulario muestra automáticamente los datos porque lee
`demoCredentials`.

Importante:

- Esto es una demostración, no un sistema seguro real.
- Los datos están visibles en el código del navegador.
- La contraseña no debe ser una contraseña verdadera.
- Para una aplicación real se debe usar un backend, una base de datos y
  contraseñas cifradas.

### Cambiar los datos mostrados en Mi cuenta

Los datos actuales están escritos directamente en
[ShopPages.tsx](/C:/Users/Jhoel/Desktop/Proyec/farmacia-react/src/pages/ShopPages.tsx),
dentro de `CuentaPage`.

Puedes encontrar y cambiar:

- `Nombre: Cliente de prueba`
- `CI: CI-DEMO-001`
- `Teléfono y correo: Datos de prueba`
- Los pedidos de ejemplo.
- Los enlaces hacia direcciones, puntos y notificaciones.

También puedes cambiar el nombre o identificador de demostración que se
muestra al iniciar sesión en `demoCredentials.ts`.

### Cambiar contraseñas en las pantallas visuales

Existen tres lugares relacionados:

- `demoCredentials.ts`: contraseña real usada actualmente por la demo.
- `RegistroPage` en `ShopPages.tsx`: formulario visual para crear una cuenta.
  Actualmente solo muestra un mensaje y no guarda datos.
- `RecuperarContrasenaPage` en `ShopPages.tsx`: formulario visual para pedir
  recuperación. Actualmente no envia correos ni cambia contraseñas.

Por ahora no hay una pantalla de "Editar perfil" o "Cambiar contraseña" con
guardado real. Para modificar la contraseña demo cambia
`demoCredentials.ts`. Al recargar la página el nuevo dato será utilizado.

### Cambiar direcciones

La pantalla `/cuenta/direcciones` esta en `DireccionesPage`, dentro de
[ShopPages.tsx](/C:/Users/Jhoel/Desktop/Proyec/farmacia-react/src/pages/ShopPages.tsx).

Puedes:

- Escribir una dirección temporalmente en el formulario.
- Verla durante el funcionamiento actual de la página.

Las direcciones se guardan solamente en el estado local de React:

```ts
const [direcciones, setDirecciones] = useState<string[]>([]);
```

Se pierden al recargar la página y no existen datos predeterminados.

### Cambiar el saldo de puntos

La página `/cuenta/puntos` esta dentro de `PuntosPage`, en
[ShopPages.tsx](/C:/Users/Jhoel/Desktop/Proyec/farmacia-react/src/pages/ShopPages.tsx).

Actualmente el saldo esta escrito directamente:

```tsx
<strong>0 puntos</strong>
```

Para mostrar otro valor demo se debe reemplazar `0` por el número deseado.
También se puede cambiar el texto `Movimientos` y el mensaje de ausencia de
movimientos.

Importante:

- Los puntos no se suman ni restan automáticamente.
- No existe una tabla de transacciones conectada.
- Comprar o agregar productos no modifica estos puntos.
- Con un backend real se debe guardar el saldo en `points_transactions`.

### Cambiar productos

Los productos iniciales están en
[productos.ts](/C:/Users/Jhoel/Desktop/Proyec/farmacia-react/src/data/productos.ts).

Para cambiar un producto modifica el bloque correspondiente. Ejemplo:

```ts
{
  id: 1,
  nombre: "Paracetamol",
  presentacion: "20 comprimidos",
  concentracion: "500 mg",
  precioVenta: 8.5,
  activo: true,
}
```

Los campos principales son:

- `nombre`: nombre visible del producto.
- `descripcion`: texto del producto.
- `presentacion`: cantidad o empaque.
- `concentracion`: dosis o porcentaje.
- `unidadMedida`: unidad como comprimido o unidad.
- `precioVenta`: precio numérico en bolivianos.
- `activo`: `true` para mostrarlo y `false` para ocultarlo.
- `requiereReceta`: indica si necesita receta.
- `imagenUrl`: ruta de una imagen pública.

No cambies el formato a texto en `precioVenta`:

```ts
precioVenta: 12.5
```

No escribas comillas:

```ts
precioVenta: "12.5"
```

### Cambiar precios desde el administrador

Puedes cambiar precios sin editar el código mediante:

1. Abrir `/admin/login`.
2. Iniciar sesión con el usuario demo configurado en
   `src/data/demoCredentials.ts`.
3. Entrar a **Productos**.
4. Pulsar **Editar** en el producto.
5. Cambiar **Precio de venta (Bs)**.
6. Pulsar **Guardar cambios**.

La edición administrativa está implementada en `AdminProductosPage`, dentro de
[AdminPages.tsx](/C:/Users/Jhoel/Desktop/Proyec/farmacia-react/src/pages/AdminPages.tsx).

La actualización usa `modificarProducto` desde
[ProductosProvider.tsx](/C:/Users/Jhoel/Desktop/Proyec/farmacia-react/src/components/ProductosProvider.tsx).

Sin embargo:

- Los cambios permanecen solo mientras la sesión de la aplicación está abierta.
- Al recargar desaparecen y vuelven los productos de
  `src/data/productos.ts`.
- No crean ni actualizan precios en una base de datos real.

### Cambiar categorías

Las categorías están en
[categorias.ts](/C:/Users/Jhoel/Desktop/Proyec/farmacia-react/src/data/categorias.ts).

Cada categoría tiene:

- `id`: número interno único.
- `nombre`: nombre mostrado.
- `descripcion`: explicación opcional.
- `activo`: si puede seleccionarse en el catálogo.

Si cambias el nombre de una categoría, revisa también el campo `categoria`
de cada producto en `productos.ts`, o usa el identificador `categoriaId`
para mantener la relación.

### Agregar imágenes de productos

Las imagenes públicas se colocan dentro de `public/`. Por ejemplo:

```text
public/
└── medicamentos/
    └── paracetamol.jpg
```

Luego se asigna en `productos.ts`:

```ts
imagenUrl: "/medicamentos/paracetamol.jpg"
```

El valor debe comenzar con `/` para referirse a la carpeta `public`.

## Que cambios personales se pueden hacer ahora

| Acción | ¿Es posible? | Donde se cambia | ¿Se guarda? |
|---|---|---|---|
| Cambiar usuario cliente demo | Sí | `src/data/demoCredentials.ts` | Sí, en el código |
| Cambiar contraseña cliente demo | Sí | `src/data/demoCredentials.ts` | Sí, en el código |
| Cambiar usuario administrador | Sí | `src/data/demoCredentials.ts` | Sí, en el código |
| Cambiar contraseña administrador | Sí | `src/data/demoCredentials.ts` | Sí, en el código |
| Cambiar nombre mostrado de cuenta | Sí | `CuentaPage` en `src/pages/ShopPages.tsx` | Sí, en el código |
| Cambiar CI mostrado | Sí | `CuentaPage` y `demoCredentials.ts` | Sí, en el código |
| Crear usuarios reales | No todavía | Requiere backend | Sí, cuando exista backend |
| Cambiar una contraseña creada por usuario | No todavía | Requiere backend seguro | Sí, cuando exista backend |
| Recuperar contraseña | No todavía | `RecuperarContrasenaPage` | No |
| Agregar dirección | Sí visualmente | `/cuenta/direcciones` | Solo mientras la página sigue abierta |
| Cambiar saldo de puntos | Sí visualmente | `PuntosPage` en `src/pages/ShopPages.tsx` | Solo en el código |
| Cambiar precio de producto | Sí demo | `/admin/productos` o `src/data/productos.ts` | Temporal o permanente en el código |

## Recorrido completo de las importaciones

Esta explicación muestra como llega el código desde una carpeta hasta la
pantalla. Las importaciones son instrucciones que indican:

> Usa el código que está guardado en este otro archivo.

No es necesario entender todos los símbolos técnicos para modificar el
proyecto. Solo hay que recordar que un archivo puede traer componentes,
datos, estilos o funciones de otro archivo.

### Inicio de la aplicación

El recorrido comienza en `index.html`:

1. `index.html` contiene el elemento `<div id="root"></div>`.
2. `src/main.tsx` busca ese elemento y le entrega la aplicación.
3. `src/main.tsx` importa `src/index.css`, que carga los estilos generales.
4. `src/main.tsx` importa `src/App.tsx`, que contiene todas las rutas.
5. `src/App.tsx` importa `src/App.css`, que contiene el diseño principal.

En resumen:

```text
index.html
    abre
src/main.tsx
    carga src/index.css
    carga src/App.tsx
        carga src/App.css
        carga las páginas
        carga los componentes
```

### Como se conectan las páginas

`src/App.tsx` es el centro de navegación. Importa dos archivos de páginas:

- `src/pages/ShopPages.tsx`: páginas disponibles para clientes.
- `src/pages/AdminPages.tsx`: páginas disponibles para administración.

Luego `App.tsx` dice qué página corresponde a cada dirección:

| Dirección escrita en el navegador | Página que se presenta |
|---|---|
| `/` | Inicio |
| `/catalogo` | Catálogo |
| `/login` | Inicio de sesión de cliente |
| `/cuenta` | Mi cuenta |
| `/admin/login` | Inicio de sesión de administrador |
| `/admin/productos` | Gestión de productos |

Si necesitas cambiar el contenido de una pantalla:

1. Busca su dirección en `src/App.tsx`.
2. Busca el nombre de la página.
3. Abre el archivo indicado y modifica esa función.

Por ejemplo:

- `/cuenta` lleva a `CuentaPage`.
- `CuentaPage` está dentro de `src/pages/ShopPages.tsx`.
- Los datos visibles se pueden cambiar dentro de esa función.
- El diseño se cambia en `src/App.css`.

### Como se conectan las páginas con los layouts

La tienda usa `src/components/ShopLayout.tsx`.

`App.tsx` coloca `ShopLayout` alrededor de todas las páginas públicas.
Después el layout presenta:

- Barra superior.
- Logo.
- Menú.
- Carrito.
- Pie de página.
- La página seleccionada en el centro.

El administrador usa `src/components/AdminLayout.tsx`.

`App.tsx` coloca `AdminLayout` alrededor de todas las páginas que comienzan
con `/admin`.
Después el layout presenta:

- Barra lateral.
- Botones de los módulos.
- Barra superior.
- Cerrado de sesión.
- La página seleccionada en el centro.

Si cambia el texto o el logo del encabezado:

- Tienda: modifica `src/components/ShopLayout.tsx`.
- Administrador: modifica `src/components/AdminLayout.tsx`.
- Diseño de ambos: modifica `src/App.css`.

### Como se conectan los productos

El recorrido de los productos es el siguiente:

```text
src/data/productos.ts
    entrega los productos iniciales
src/components/ProductosProvider.tsx
    guarda y permite modificar los productos
src/App.tsx
    entrega el provider a toda la aplicación
src/pages/ShopPages.tsx
    pide los productos para mostrarlos
src/components/CatalogoProductos.tsx
    organiza varias tarjetas
src/components/ProductoCard.tsx
    presenta una tarjeta individual
```

Para entender qué contiene cada archivo:

- `productos.ts`: contiene los datos escritos inicialmente.
- `ProductosProvider.tsx`: mantiene los cambios hechos durante la sesión.
- `CatalogoProductos.tsx`: recibe varios productos y los coloca en una lista.
- `ProductoCard.tsx`: decide cómo presenta el nombre, precio e imagen de un
  producto.
- `ShopPages.tsx`: usa estos componentes dentro de la página de inicio y del
  catálogo.

Dónde hacer cada cambio:

| Cambio deseado | Archivo donde se escribe | Dónde se presenta |
|---|---|---|
| Nombre inicial de producto | `src/data/productos.ts` | Tarjeta y detalle del producto |
| Precio inicial | `src/data/productos.ts` | Tarjeta, carrito y detalle |
| Descripción inicial | `src/data/productos.ts` | Página de detalle |
| Ocultar un producto | Cambiar `activo` a `false` | Deja de aparecer en la tienda |
| Imagen inicial | `imagenUrl` en `productos.ts` | Tarjeta y detalle |
| Cambios temporales de producto | `/admin/productos` | Catálogo y panel administrativo |

Los productos iniciales se cargan desde `src/data/productos.ts`. Los cambios
hechos desde el administrador se guardan solamente en
`src/components/ProductosProvider.tsx` mientras la página sigue abierta.

### Como se conecta el carrito

El recorrido del carrito es el siguiente:

```text
src/contexts/cartContext.ts
    define los datos disponibles
src/components/CartContext.tsx
    guarda los productos agregados
src/components/useCart.ts
    permite leer o modificar el carrito
src/pages/ShopPages.tsx
    usa el carrito en catálogo, detalle y pago
src/components/ShopLayout.tsx
    muestra la cantidad de productos junto a Carrito
```

Dónde cambiar cada cosa:

- Agregar o quitar productos: `src/components/CartContext.tsx`.
- Mostrar el número de productos: `src/components/ShopLayout.tsx`.
- Diseño del panel lateral: `src/App.css`, usando las clases que comienzan
  con `cart-`.
- Página completa del carrito: `CarritoPage` en `src/pages/ShopPages.tsx`.
- Total del pedido: `CheckoutPage` en `src/pages/ShopPages.tsx`.

### Como se conecta el inicio de sesión

El recorrido del acceso es el siguiente:

```text
src/data/demoCredentials.ts
    contiene usuario o CI y contraseña demo
src/components/InicioSesion.tsx
    muestra el formulario y compara los datos
src/contexts/demoAuthContext.ts
    define si la persona es cliente o administrador
src/components/DemoAuthProvider.tsx
    guarda temporalmente el rol iniciado
src/components/useDemoAuth.ts
    permite consultar o cerrar la sesión
src/App.tsx
    protege las rutas según el rol
```

Para cambiar el acceso:

- Usuario, contraseña o CI demo: `src/data/demoCredentials.ts`.
- Etiquetas o contenido del formulario: `src/components/InicioSesion.tsx`.
- Diseño del formulario: clases `login-*` en `src/App.css`.
- Página visual de crear cuenta: `RegistroPage` en `src/pages/ShopPages.tsx`.
- Página visual de recuperar contraseña: `RecuperarContrasenaPage` en
  `src/pages/ShopPages.tsx`.
- Duración de la sesión: `src/components/DemoAuthProvider.tsx`.

Actualmente el inicio de sesión se guarda en `sessionStorage`. Eso significa
que el acceso puede mantenerse al actualizar o cambiar de página dentro de
la misma pestaña, pero desaparece al cerrarla o según se cambie el estado
de navegación del navegador.

### Como se conectan los colores

Hay dos niveles de colores:

1. Colores generales, definidos una sola vez en `src/index.css`.
2. Colores especiales de una sección, definidos en `src/App.css`.

Para cambiar un color general:

1. Abre `src/index.css`.
2. Busca `:root`.
3. Cambia una variable como `--color-primary`.
4. El cambio se aplica a todas las partes que usan esa variable.

Ejemplos:

- `--color-primary`: rojo principal.
- `--color-primary-hover`: rojo al pasar el mouse.
- `--color-primary-soft`: fondo rojo suave.
- `--color-secondary`: verde secundario.
- `--color-text-primary`: texto principal.
- `--color-text-muted`: texto gris de apoyo.
- `--color-border`: bordes.

Para cambiar solamente una parte:

1. Abre `src/App.css`.
2. Busca el nombre de la sección.
3. Cambia el color dentro de esa clase.

Ejemplos:

- Tienda: busca `.store-header`.
- Inicio: busca `.hero`.
- Productos: busca `.product-card`.
- Login: busca `.login-card`.
- Carrito: busca `.cart-panel`.
- Administrador: busca `.admin-sidebar`.

### Como se conectan las imágenes

Las imágenes públicas se guardan en la carpeta `public`.

Ejemplo:

```text
public/
├── ImaginesDesign/
│   ├── Logo.png
│   ├── Banner.png
│   └── Banner2.png
└── medicamentos/
```

Después se escribe la ruta en el componente o dato correspondiente:

- Logo: `const logoFarmacia = "/ImaginesDesign/Logo.png"` en los layouts.
- Banner: se usa desde `src/pages/ShopPages.tsx`.
- Imagen de producto: `imagenUrl` en `src/data/productos.ts`.

Si se reemplaza `public/ImaginesDesign/Logo.png` por otra imagen con el mismo
nombre, el logo cambia sin modificar el código.

### Cambios rápidos por objetivo

| Lo que quieres cambiar | Archivo principal | Resultado visible |
|---|---|---|
| Marca o nombre general | `src/components/ShopLayout.tsx` | Cabecera y pie de tienda |
| Nombre del panel administrativo | `src/components/AdminLayout.tsx` | Barra lateral administrativa |
| Ruta de navegación | `src/App.tsx` | Qué página abre una dirección |
| Contenido de inicio | `InicioPage` en `src/pages/ShopPages.tsx` | Página principal `/` |
| Contenido del catálogo | `CatalogoPage` en `src/pages/ShopPages.tsx` | Página `/catalogo` |
| Datos de la cuenta | `CuentaPage` en `src/pages/ShopPages.tsx` | Página `/cuenta` |
| Datos de puntos | `PuntosPage` en `src/pages/ShopPages.tsx` | Página `/cuenta/puntos` |
| Datos iniciales de productos | `src/data/productos.ts` | Tarjetas y detalles |
| Productos temporales agregados | `/admin/productos` | Catálogo durante la sesión |
| Diseño general | `src/index.css` | Colores y elementos generales |
| Diseño de pantallas | `src/App.css` | Cabecera, tarjetas, formularios y paneles |
| Acceso de demostración | `src/data/demoCredentials.ts` | Usuario, CI y contraseña |

## Explicacion completa de las carpetas

Toda la interfaz esta formada por piezas que trabajan juntas. Cada carpeta
tiene una responsabilidad sencilla:

```text
src/
├── components/  piezas reutilizables y estructuras de la página
├── contexts/    información compartida y definición de tipos internos
├── data/        datos de demostración escritos en el proyecto
├── pages/       contenido completo de cada pantalla
├── types/       reglas sobre cómo deben verse los datos
├── App.tsx      rutas y proveedores generales
├── App.css      diseño de las interfaces
├── index.css    estilos generales y colores globales
└── main.tsx     punto de entrada de React
```

## Que se presenta primero

Cuando abres `http://localhost:5173/` aparece la página principal:

1. `main.tsx` inicia React.
2. `App.tsx` activa los contextos y la navegación.
3. `App.tsx` encuentra la dirección `/`.
4. `ShopLayout.tsx` dibuja la cabecera, el menú y el pie.
5. `InicioPage`, dentro de `ShopPages.tsx`, dibuja el contenido central.
6. `CatalogoProductos.tsx` dibuja las tarjetas destacadas.
7. `ProductoCard.tsx` dibuja cada tarjeta individual.
8. `App.css` aplica el diseño y `index.css` aplica los estilos generales.

La primera página visible contiene textos como:

- `Encuentra el producto que necesitas`
- `Productos activos`
- `Medicamentos más relevantes`
- `Información importante`

Estos textos están en `InicioPage`, dentro de
`src/pages/ShopPages.tsx`. Para cambiarlos modifica esa función.

Las partes exteriores están en `src/components/ShopLayout.tsx`:

- Barra superior.
- Logo.
- Acceso de personal.
- Navegación.
- Botón de carrito.
- Pie de página.

## Carpeta `components`

Esta carpeta contiene componentes reutilizables. Un componente es una parte
que puede aparecer dentro de varias páginas.

| Archivo | Que hace | Lo que presenta |
|---|---|---|
| `ShopLayout.tsx` | Diseño exterior de la tienda. | Cabecera, menú, carrito y pie. |
| `AdminLayout.tsx` | Diseño exterior del administrador. | Barra lateral y barra superior. |
| `ProductoCard.tsx` | Presenta un producto individual. | Nombre, precio, categoría y botón. |
| `CatalogoProductos.tsx` | Recibe una lista y muestra varias tarjetas. | Conjunto de productos. |
| `InicioSesion.tsx` | Contiene el formulario de acceso. | Inicio de sesión de cliente o administrador. |
| `AdminTable.tsx` | Presenta una tabla con datos y columnas. | Tablas del panel administrativo. |
| `RequireDemoRole.tsx` | Comprueba el rol antes de mostrar una ruta. | Redirecciona si no hay permiso. |
| `CartContext.tsx` | Guarda y modifica los productos del carrito. | No tiene diseño propio. |
| `ProductosProvider.tsx` | Guarda los productos disponibles en React. | No tiene diseño propio. |
| `DemoAuthProvider.tsx` | Guarda el rol de acceso temporal. | No tiene diseño propio. |

Las carpetas de hooks contienen funciones auxiliares:

| Archivo | Para qué se usa |
|---|---|
| `useCart.ts` | Permite leer el carrito desde cualquier componente. |
| `useProductos.ts` | Permite leer o modificar productos desde cualquier página. |
| `useDemoAuth.ts` | Permite conocer el rol o cerrar la sesión. |

Estos archivos no muestran una sección completa por sí solos. Sirven para que
otras funciones accedan a información que ya fue guardada.

## Carpeta `contexts`

Los contextos son contenedores para información compartida. El nombre no
cambia lo que el usuario ve. Sirven para comunicar archivos.

| Archivo | Información que guarda |
|---|---|
| `cartContext.ts` | Productos del carrito, cantidad y subtotal. |
| `productosContext.ts` | Lista de productos y operaciones para cambiarla. |
| `demoAuthContext.ts` | Rol actual: cliente, administrador o ningún rol. |

Cada contexto normalmente trabaja con dos archivos:

- El archivo de `contexts/` define qué datos existen.
- El archivo de `components/` crea esos datos y los proporciona.
- El archivo `use...ts` permite leerlos.

Por ejemplo:

```text
cartContext.ts
    define el carrito
CartContext.tsx
    crea y modifica el carrito
useCart.ts
    permite usar el carrito
ShopLayout.tsx o ShopPages.tsx
    presentan el contenido usando el carrito
```

## Carpeta `data`

Esta carpeta contiene los datos iniciales que están escritos en el proyecto.

| Archivo | Contenido |
|---|---|
| `productos.ts` | Nombre, precio, categoría, descripción e imagen de productos. |
| `categorias.ts` | Lista de categorías disponibles. |
| `demoCredentials.ts` | Usuario, CI y contraseñas demo. |
| `adminData.ts` | Información demo utilizada por tablas y módulos administrativos. |
| `reportData.ts` | Información utilizada por la pantalla de reportes. |

La interfaz muestra estos datos después de que un componente los importa.

Ejemplos:

- `productos.ts` se importa en `ProductosProvider.tsx`.
- `categorias.ts` se importa en `ShopPages.tsx` y `AdminPages.tsx`.
- `demoCredentials.ts` se importa en `InicioSesion.tsx`.
- `adminData.ts` se importa en `AdminPages.tsx`.
- `reportData.ts` se importa en `AdminPages.tsx`.

Cambiar estos archivos modifica lo que aparece al cargar la aplicación.
Cambios hechos desde `/admin` pueden ser temporales y reemplazan los datos
solo en memoria.

## Carpeta `pages`

Esta carpeta contiene las pantallas completas.

### `ShopPages.tsx`

Contiene las páginas visibles para clientes:

- `InicioPage`: contenido inicial.
- `CatalogoPage`: catálogo y filtros.
- `InicioSesionPage`: acceso del cliente.
- `RegistroPage`: formulario de registro.
- `RecuperarContrasenaPage`: recuperación visual.
- `CuentaPage`: datos del cliente.
- `DireccionesPage`: direcciones temporales.
- `PedidosPage`: pedidos demo.
- `PuntosPage`: saldo demo.
- `PromocionesPage`: promociones demo.
- `NotificacionesPage`: mensajes demo.
- `ProductoDetallePage`: detalle de producto.
- `CarritoPage`: productos agregados.
- `CheckoutPage`: resumen de compra demo.
- `PedidoDetallePage`: seguimiento demo.
- `NotFoundPage`: página no encontrada.

Cada función exportada se convierte en una página que puede usar `App.tsx`.

### `AdminPages.tsx`

Contiene las pantallas del panel administrativo:

- `AdminLoginPage`: acceso del administrador.
- `AdminDashboardPage`: resumen.
- `AdminProductosPage`: creación y edición temporal de productos.
- `AdminModulePage`: otros módulos como categorías o inventario.
- `ReportesPage`: datos y gráficos demo.

Todas estas funciones se encuentran dentro de un solo archivo. Para cambiar
una de ellas busca su nombre y modifica su contenido.

## Carpeta `types`

Los tipos describen la forma esperada de los datos. No dibujan botones ni
modifican la interfaz.

| Archivo | Describe |
|---|---|
| `types.ts` | Productos, categorías e items del carrito. |
| `admin.ts` | Forma de las columnas utilizadas por `AdminTable.tsx`. |

Por ejemplo, `Producto` indica que un producto tiene:

- `nombre`
- `descripcion`
- `precioVenta`
- `activo`
- `categoriaId`
- `imagenUrl`

Debes revisar `types.ts` si agregas una propiedad nueva a un producto.
Si solo cambias un dato existente, normalmente no necesitas tocar esta
carpeta.

## Como se exporta y se importa

Cuando un archivo usa:

```ts
export function CuentaPage() {
```

significa que permite que otra sección importe `CuentaPage`.

`App.tsx` importa varias funciones del mismo archivo así:

```tsx
import { CuentaPage, PuntosPage, PedidosPage } from "./pages/ShopPages";
```

Luego las usa dentro de una ruta:

```tsx
<Route path="cuenta" element={<CuentaPage />} />
```

Otros archivos usan exportación predeterminada, por ejemplo:

```tsx
export default ShopLayout;
```

Esa función puede importarse con un nombre elegido, como:

```tsx
import ShopLayout from "./components/ShopLayout";
```

### Resumen práctico de exportaciones

| Tipo de contenido | Forma habitual |
|---|---|
| Varias páginas en un archivo | `export function NombrePage()` |
| Componente individual importante | `export default NombreComponente` |
| Datos iniciales | `export const nombreDatos = [...]` |
| Contexto compartido | `export const NombreContext = createContext(...)` |
| Tipo o estructura | `export interface NombreTipo { ... }` |
| Hook reutilizable | `export function useNombre() { ... }` |

## Lista exacta de cambios por carpeta

| Carpeta o archivo | Qué cambia |
|---|---|
| `components/ShopLayout.tsx` | Cabecera, menú y pie de tienda. |
| `components/AdminLayout.tsx` | Barra lateral y barra superior administrativa. |
| `components/ProductoCard.tsx` | Diseño de una tarjeta individual. |
| `components/InicioSesion.tsx` | Formulario y validación demo de acceso. |
| `components/ProductosProvider.tsx` | Cambios temporales de productos. |
| `contexts/` | Funciona como puente de datos compartidos. |
| `data/productos.ts` | Productos que aparecen desde el inicio. |
| `data/categorias.ts` | Categorías disponibles. |
| `data/demoCredentials.ts` | Cuentas demo de cliente y administrador. |
| `data/adminData.ts` | Datos usados por módulos administrativos. |
| `data/reportData.ts` | Datos mostrados en reportes. |
| `pages/ShopPages.tsx` | Contenido completo de la tienda y la cuenta. |
| `pages/AdminPages.tsx` | Contenido completo del administrador. |
| `types/` | Estructura de los datos. |
| `App.tsx` | Rutas, protecciones y relación entre componentes. |
| `App.css` | Diseño de casi todas las pantallas. |
| `index.css` | Colores generales y estilos básicos. |
| `main.tsx` | Conexión inicial de React con la página HTML. |
