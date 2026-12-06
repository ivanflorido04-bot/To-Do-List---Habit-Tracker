# To-Do List

Aplicación de tareas hecha con **React 19** y **Vite**.

## Requisitos

- [Node.js](https://nodejs.org/) 20.19 o superior (recomendado: la versión LTS)

## Puesta en marcha

```bash
npm install     # instala las dependencias (solo la primera vez)
npm run dev     # arranca el servidor de desarrollo y abre el navegador
```

Otros comandos:

```bash
npm run build   # genera la versión de producción en /dist
npm run preview # sirve la versión de producción en local
```

## Estructura

```
├── index.html            # punto de entrada HTML
├── public/               # archivos estáticos (favicon…)
└── src/
    ├── main.jsx          # monta React en #root
    ├── App.jsx           # componente raíz: estado de filtros y composición
    ├── index.css         # estilos globales, tema claro/oscuro y responsive
    ├── components/       # componentes de interfaz
    │   ├── Header.jsx
    │   ├── TaskForm.jsx  # crear y editar tareas
    │   ├── FilterBar.jsx # estado, categoría y búsqueda
    │   ├── TaskList.jsx
    │   └── TaskItem.jsx
    ├── hooks/
    │   ├── useLocalStorage.js
    │   └── useTasks.js   # lógica de tareas (añadir, editar, completar, borrar)
    └── utils/
        └── constants.js  # categorías, prioridades y filtros
```

## Funcionalidades incluidas

- Crear, editar, completar y eliminar tareas
- Categorías, prioridad (alta/media/baja) y fecha límite
- Filtros por estado y categoría, y búsqueda por texto
- Aviso de tareas vencidas y barra de progreso
- Guardado automático en `localStorage`
- Diseño responsive y modo oscuro automático

## Próximos pasos

La lógica de datos está aislada en `src/hooks/useTasks.js`, así que se puede
cambiar `localStorage` por una base de datos (por ejemplo Supabase) sin
reescribir los componentes.
