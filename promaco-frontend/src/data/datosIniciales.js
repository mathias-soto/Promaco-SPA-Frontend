// =========================================================
// CONTENIDO FIJO DEL FRONTEND
// Desde la entrega 3, productos, categorías, usuarios y órdenes
// están en la base de datos del backend (los carga la clase
// DatosIniciales.java la primera vez que arranca la API).
// Aquí solo quedan los textos del blog y la lista de regiones.
// =========================================================

export const BLOGS = [
  {
    id: 1, titulo: 'Nuevas herramientas inalámbricas ya disponibles', fecha: '2026-09-28', imagen: '/img/taladro_inalambrico.jpg',
    resumen: 'Sumamos taladros y equipos a batería de última generación a nuestro catálogo industrial.',
    contenido: [
      'Las herramientas inalámbricas se han vuelto el estándar en obra: no dependen de extensiones, son más seguras y permiten trabajar en altura o en terreno sin conexión eléctrica.',
      'En Promaco incorporamos una nueva línea de taladros percutores, esmeriles y sierras con baterías de ion de litio de 20V intercambiables entre equipos.',
      'Recuerda revisar la sección de Ofertas: varios de estos equipos tienen precio de lanzamiento por tiempo limitado.',
    ],
  },
  {
    id: 2, titulo: 'Tips para elegir el cemento correcto', fecha: '2026-10-05', imagen: '/img/cemento.jpg',
    resumen: 'Te contamos qué diferencia hay entre los tipos de cemento y cuál usar según tu proyecto.',
    contenido: [
      'No todos los cementos sirven para lo mismo. El cemento de uso general es ideal para morteros y hormigones de obra menor, mientras que los de alta resistencia se usan en elementos estructurales.',
      'Para radieres y fundaciones conviene combinar el cemento con arena gruesa y gravilla en la dosificación indicada por el fabricante.',
      'Si tu obra supera las 50 unidades, aprovecha nuestra Promoción Constructor con 15% de descuento automático en el carrito.',
    ],
  },
];

export const REGIONES = {
  'Región Metropolitana de Santiago': ['Santiago', 'Cerrillos', 'Maipú', 'Puente Alto', 'Providencia', 'Ñuñoa', 'La Florida'],
  'Región de Valparaíso': ['Valparaíso', 'Viña del Mar', 'Quilpué', 'Villa Alemana'],
  'Región del Biobío': ['Concepción', 'Talcahuano', 'Chillán', 'Los Ángeles'],
  'Región de Antofagasta': ['Antofagasta', 'Calama', 'Mejillones'],
};
