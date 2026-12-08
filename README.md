# 📋 Control de Asistencias · Registro Universitario

[![GitHub Pages](https://img.shields.io/badge/Demo%20en%20vivo-GitHub%20Pages-059669?style=for-the-badge&logo=github)](https://diegol117.github.io/control-asistencias-universidad/)
[![Licencia MIT](https://img.shields.io/badge/LICENCIA-MIT-0284C7?style=for-the-badge)]()
[![Sin Backend](https://img.shields.io/badge/100%25%20CLIENT--SIDE-HTML%20%7C%20JS%20%7C%20TAILWIND-334155?style=for-the-badge)]()

Aplicación web ligera, gratuita y **100% client-side** diseñada para profesores y docentes universitarios que necesitan llevar el **control de asistencias por asignatura y sección** de forma rápida, visual y lista para entregar a coordinación académica o control de estudios.

👉 **Accede a la herramienta aquí:** [https://diegol117.github.io/control-asistencias-universidad/](https://diegol117.github.io/control-asistencias-universidad/)

---

## ✨ Características Principales

* **Calendario automático configurable (1 a 32 sesiones):** Introduce la fecha de inicio, la cantidad exacta de clases (por defecto `16`, hasta un máximo de `32`) y opcionalmente un segundo día de clase semanal; el sistema calcula y agrupa las fechas por mes automáticamente.
* **Registro visual de un clic:** Alterna rápidamente entre sin registro (`○`) y presente (`●`), con conteo en tiempo real por cada sesión.
* **Identificación docente en formato académico:** Convierte automáticamente el nombre y apellido del profesor al formato estándar `Apellido, N.` (ej. `Diego Linares` → `Linares, D.`) para incluirlo en el pie del documento impreso.
* **Importación masiva desde Excel (`.xlsx`):** Detecta automáticamente las columnas de **Cédula** y **Nombre/Apellido** en listas institucionales sin importar en qué fila comience el encabezado.
* **Exportación a Excel (`.xlsx`) con fórmulas:** Genera una hoja de cálculo estilizada con `ExcelJS` que incluye el total de asistencias (`COUNTIF`) y el **porcentaje de asistencia individual** por estudiante.
* **Impresión y exportación a PDF limpia:** Hoja de estilo `@media print` optimizada en tamaño Carta, con agrupación mensual (abreviando automáticamente el último mes a 3 letras si supera las 30 sesiones), firma del profesor y estadísticas centradas (total de inscritos, promedio y porcentaje con valoración: *Bueno*, *Aceptable* o *Bajo*).
* **Modo Oscuro y Modo Claro:** Interfaz adaptable con persistencia de tema en el navegador.
* **Privacidad total:** Todos los datos se procesan localmente en tu navegador; ninguna lista de estudiantes o cédulas se envía a servidores externos.

---

## 🚀 Uso Rápido

1. Abre **[Control de Asistencias](https://diegol117.github.io/control-asistencias-universidad/)**.
2. Completa los datos de **Asignatura / Sección**, **Profesor (Nombre y Apellido)**, **N° de Sesiones** y **Fecha de Inicio**.
3. Importa tu listado de estudiantes en formato `.xlsx` o agrégalos manualmente con el botón **`+ Estudiante`**.
4. Marca las asistencias haciendo clic sobre los círculos (`○` → `●`).
5. Descarga el reporte en **Excel (`.xlsx`)** o haz clic en **🖨️ PDF** para guardar/imprimir el acta de asistencia.

---

## 🛠️ Tecnologías Utilizadas

* **HTML5 & JavaScript (ES6+)** sin dependencias de servidor.
* **Tailwind CSS** (CDN) para diseño responsivo y soporte de modo claro/oscuro.
* **SheetJS (`xlsx`)** para lectura e importación inteligente de listados en Excel.
* **ExcelJS** para generación de archivos `.xlsx` con estilos y fórmulas nativas.

---

## 🔗 Herramientas Relacionadas

* 📝 **[Sistema de Registro de Notas](https://diegol117.github.io/sistema-registro-notas/):** Módulo complementario para gestión de calificaciones, evaluaciones parciales y actas finales.

---

## 📄 Licencia

Este proyecto se distribuye bajo la licencia **MIT**. Puedes usarlo, adaptarlo y compartirlo libremente para fines académicos y docentes.
