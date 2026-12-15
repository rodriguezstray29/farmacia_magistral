# Farmacia React

Frontend de demostración para una farmacia, construido con React, TypeScript y
Vite.

## Ejecutar

```sh
npm install
npm run dev
```

`npm run build` ejecuta la comprobación de TypeScript y genera la aplicación
estática en `dist`.

## Alcance actual

- La tienda y el panel administrativo usan datos locales de demostración; no
  existe conexión con MySQL o NestJS.
- El estado `activo` de un producto sigue el campo `products.activo`: los
  productos inactivos no aparecen en la tienda ni en su página de detalle. El
  cambio desde administración solo dura durante la sesión.
- Las imágenes opcionales usan `imagenUrl`. Para productos nuevos, guarda la
  imagen dentro de `public/medicamentos` y escribe su ruta pública, por ejemplo
  `/medicamentos/paracetamol.jpg`; las tarjetas y el detalle la mostrarán sin
  un icono de sustitución.
- La pantalla de reportes muestra datos ficticios basados en las vistas del SQL:
  ventas mensuales, productos más vendidos, inventario por vencer, alertas de
  stock mínimo, pedidos, pagos, sucursales y clientes frecuentes.
- El catálogo usa las categorías definidas por `categories` y los campos de
  `products`; las categorías de tienda se limitan a las que tienen productos
  activos. El formulario es una demostración local, no escribe en la base.
- El inicio de sesión es provisional. La autenticación, los permisos, la
  persistencia, la exportación y los cálculos finales deben validarse e
  implementarse en el backend antes de usar datos reales.
