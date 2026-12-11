import { EstadoPartido, Fase, PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const partidosFinal = [
  {
    fase: Fase.fase_3,
    jornada: 26,
    localNombre: "Independiente Santa Fe",
    visitanteNombre: "Atlético Bucaramanga",
    fecha_hora_partido: new Date("2026-12-13T23:30:00.000Z"),
    hora_cierre_predicciones: new Date("2026-12-13T23:00:00.000Z"),
    estadio: "Estadio Nemesio Camacho El Campín",
  },
  {
    fase: Fase.fase_3,
    jornada: 27,
    localNombre: "Atlético Bucaramanga",
    visitanteNombre: "Independiente Santa Fe",
    fecha_hora_partido: new Date("2026-12-17T00:30:00.000Z"),
    hora_cierre_predicciones: new Date("2026-12-17T00:00:00.000Z"),
    estadio: "Estadio Américo Montanini",
  },
];

async function main() {
  console.log("--- INSERTANDO FINAL IDA Y VUELTA ---");
  const equipos = await prisma.equipo.findMany({ select: { id: true, nombre: true } });
  const equipoPorNombre = new Map(equipos.map((equipo) => [equipo.nombre.trim().toLowerCase(), equipo.id]));

  for (const partido of partidosFinal) {
    const localId = equipoPorNombre.get(partido.localNombre.toLowerCase());
    const visitanteId = equipoPorNombre.get(partido.visitanteNombre.toLowerCase());

    if (!localId || !visitanteId) {
      throw new Error(`No se encontró ${partido.localNombre} o ${partido.visitanteNombre} en la base de datos.`);
    }

    const guardado = await prisma.partido.upsert({
      where: {
        fase_equipo_local_id_equipo_visitante_id: {
          fase: partido.fase,
          equipo_local_id: localId,
          equipo_visitante_id: visitanteId,
        },
      },
      update: {
        jornada: partido.jornada,
        grupo: null,
        fecha_hora_partido: partido.fecha_hora_partido,
        hora_cierre_predicciones: partido.hora_cierre_predicciones,
        estadio: partido.estadio,
      },
      create: {
        fase: partido.fase,
        jornada: partido.jornada,
        grupo: null,
        equipo_local_id: localId,
        equipo_visitante_id: visitanteId,
        fecha_hora_partido: partido.fecha_hora_partido,
        hora_cierre_predicciones: partido.hora_cierre_predicciones,
        estadio: partido.estadio,
        estado: EstadoPartido.programado,
      },
      include: {
        equipo_local: { select: { nombre: true } },
        equipo_visitante: { select: { nombre: true } },
      },
    });

    console.log(
      `[OK] ID ${guardado.id} | J${guardado.jornada} | ${guardado.equipo_local.nombre} vs. ${guardado.equipo_visitante.nombre} | ${guardado.fecha_hora_partido.toISOString()}`,
    );
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
