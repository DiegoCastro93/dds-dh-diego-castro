# Diagrama de casos de uso

Hay un único actor: el **Gerente de operaciones hoteleras**, que registra los hoteles de la compañía y configura sus habitaciones. El sistema no tiene autenticación ni administradores de catálogos. Las ciudades, los tipos de habitación y las acomodaciones se cargan con seeders, y el gerente solo los consulta, como opciones de los formularios.

Mermaid no tiene un diagrama de casos de uso propio, así que se dibuja con un flowchart. El actor queda a la izquierda y los casos de uso, como óvalos, dentro del límite del sistema. Las flechas punteadas son relaciones `«include»`: el caso de origen siempre ejecuta el de destino.

```mermaid
flowchart LR
    gerente(["👤 Gerente de operaciones hoteleras"])

    subgraph sistema["Sistema de gestión de hoteles Decameron"]
        UC1(["Listar y buscar hoteles"])
        UC2(["Registrar hotel"])
        UC4(["Editar hotel"])
        UC5(["Eliminar hotel"])
        UC3(["Consultar detalle del hotel"])
        UC6(["Agregar habitaciones"])
        UC7(["Editar habitaciones"])
        UC8(["Eliminar habitaciones"])

        V1(["Validar datos del hotel<br/>nombre y NIT únicos, formato del NIT,<br/>máximo ≥ habitaciones configuradas"])
        CAT(["Consultar catálogos<br/>ciudades, tipos y acomodaciones"])
        V2(["Validar habitaciones<br/>suma ≤ máximo, combinación permitida<br/>y no repetida en el hotel"])
        CONF(["Confirmar eliminación"])
    end

    gerente --- UC1
    gerente --- UC2
    gerente --- UC4
    gerente --- UC5
    gerente --- UC3
    gerente --- UC6
    gerente --- UC7
    gerente --- UC8

    UC2 -.->|«include»| V1
    UC4 -.->|«include»| V1
    UC2 -.->|«include»| CAT
    UC4 -.->|«include»| CAT
    UC6 -.->|«include»| CAT
    UC7 -.->|«include»| CAT
    UC6 -.->|«include»| V2
    UC7 -.->|«include»| V2
    UC5 -.->|«include»| CONF
    UC8 -.->|«include»| CONF
```

## Descripción de los casos de uso

| Caso de uso | Descripción | Reglas |
|---|---|---|
| Listar y buscar hoteles | Ver los hoteles paginados con ciudad, NIT y "configuradas / máximo", y buscar por nombre. | — |
| Registrar hotel | Crear un hotel con nombre, dirección, ciudad, NIT y máximo de habitaciones. | Nombre único sin distinguir mayúsculas; NIT único y con formato `^\d{5,10}-\d$`; máximo entre 1 y 10.000. |
| Consultar detalle del hotel | Ver los datos del hotel, sus habitaciones configuradas y "Configuradas X de Y". | — |
| Editar hotel | Cambiar los datos del hotel. | Las de registrar, más: el máximo no puede quedar por debajo de lo ya configurado. |
| Eliminar hotel | Borrar el hotel y, con él, sus habitaciones. | Pide confirmación. |
| Agregar habitaciones | Desde el detalle, agregar una cantidad de un tipo con una acomodación. | La suma no supera el máximo; la combinación está permitida y no está repetida en el hotel. |
| Editar habitaciones | Cambiar cantidad, tipo o acomodación de un registro. | Las de agregar; para la capacidad no se cuenta la cantidad actual del propio registro. |
| Eliminar habitaciones | Borrar un registro de habitaciones del hotel. | Pide confirmación. |

Agregar, editar y eliminar habitaciones se hacen desde la pantalla de detalle del hotel: en UML son extensiones («extend») de *Consultar detalle del hotel*. No se dibujan para que el diagrama se lea mejor. Todas las validaciones se hacen en el backend, que tiene la última palabra. El frontend repite las mismas reglas para avisar antes de enviar.
