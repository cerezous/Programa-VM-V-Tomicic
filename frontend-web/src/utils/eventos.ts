import AgregarEventoModal, {
  EventoGuardado,
  zonasLesion as opcionesZonasLesion,
  complicacionesVM as opcionesComplicacionesVM
} from '../components/AgregarEventoModal';

// Nota: la importación directa de AgregarEventoModal asegura que los tipos compartidos permanezcan sincronizados.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const _unused = AgregarEventoModal;

export const obtenerUsuarioRegistro = (evento: EventoGuardado): string => {
  if (evento.user) {
    return evento.user;
  }

  const registradoPor = evento.detalle_evento?.registrado_por;
  if (registradoPor !== null && registradoPor !== undefined && registradoPor !== '') {
    return String(registradoPor);
  }

  if (evento.id_usuario) {
    return evento.id_usuario;
  }

  return 'N/A';
};

export const obtenerResumenEvento = (evento: EventoGuardado): string => {
  switch (evento.tipo_evento) {
    case 'Pronación':
      return evento.pafi_pre_prono !== null && evento.pafi_pre_prono !== undefined
        ? `PaFi motivo pronación: ${evento.pafi_pre_prono}`
        : 'Sin detalle';
    case 'Supinación':
      if (
        evento.pafi_pre_supino !== null &&
        evento.pafi_pre_supino !== undefined &&
        evento.pafi_post_supino !== null &&
        evento.pafi_post_supino !== undefined
      ) {
        return `PaFi pre/post: ${evento.pafi_pre_supino} / ${evento.pafi_post_supino}`;
      }
      if (
        evento.pafi_pre_supino !== null &&
        evento.pafi_pre_supino !== undefined
      ) {
        return `PaFi pre Supino: ${evento.pafi_pre_supino}`;
      }
      if (
        evento.pafi_post_supino !== null &&
        evento.pafi_post_supino !== undefined
      ) {
        return `PaFi post Supino: ${evento.pafi_post_supino}`;
      }
      return 'Sin detalle';
    case 'PVE': {
      const numero =
        evento.detalle_evento?.numero_pve !== undefined &&
        evento.detalle_evento?.numero_pve !== null
          ? `N° PVE: ${evento.detalle_evento.numero_pve}`
          : null;
      const resultado =
        evento.detalle_evento?.resultado_pve !== undefined &&
        evento.detalle_evento?.resultado_pve !== null &&
        evento.detalle_evento?.resultado_pve !== ''
          ? String(evento.detalle_evento.resultado_pve)
          : null;

      if (numero && resultado) {
        return `${numero} | ${resultado}`;
      }
      if (numero) {
        return numero;
      }
      if (resultado) {
        return resultado;
      }
      return 'Sin detalle';
    }
    case 'Inicio ECMO':
      return evento.pafi_pre_ecmo !== null && evento.pafi_pre_ecmo !== undefined
        ? `PaFi previa: ${evento.pafi_pre_ecmo}`
        : 'Sin detalle';
    case 'Fin ECMO':
      return evento.pafi_fin_ecmo !== null && evento.pafi_fin_ecmo !== undefined
        ? `PaFi posterior: ${evento.pafi_fin_ecmo}`
        : 'Sin detalle';
    default:
      if (evento.tipo_evento === 'Lesión') {
        const zona = (() => {
          const valor = evento.tipo_lesion;
          const zonaEncontrada = opcionesZonasLesion.find((z) => z.value === valor);
          if (zonaEncontrada) return zonaEncontrada.label;
          if (typeof valor === 'string' && valor.trim() !== '') return valor;
          return null;
        })();

        const grado = evento.grado_lesion;
        const lado = evento.lado_lesion;

        const partes: string[] = [];
        if (zona) partes.push(zona);
        if (grado) partes.push(`Grado ${grado}`);
        if (lado) partes.push(lado);

        if (partes.length > 0) {
          return partes.join(' • ');
        }
      }
      if (evento.nombre_complicacion) {
        if (evento.tipo_evento === 'Complicaciones de VM') {
          const compEncontrada = opcionesComplicacionesVM.find((comp) => comp.value === evento.nombre_complicacion);
          if (compEncontrada) {
            return compEncontrada.label;
          }
        }
        return evento.nombre_complicacion;
      }
      if (evento.detalle_evento?.descripcion) {
        return String(evento.detalle_evento.descripcion);
      }
      return 'Sin detalle';
  }
};

export const obtenerTimestampEvento = (evento: EventoGuardado): number => {
  if (!evento) return 0;
  const fuentes = [evento.fecha_evento, evento.updated_at, evento.created_at];

  for (const fuente of fuentes) {
    if (!fuente) continue;
    const referencia = fuente.includes('T') ? fuente : `${fuente}T12:00:00`;
    const tiempo = new Date(referencia).getTime();
    if (!Number.isNaN(tiempo)) {
      return tiempo;
    }
  }

  return 0;
};

export const ordenarEventosPorFecha = (eventos: EventoGuardado[]): EventoGuardado[] => {
  return [...eventos].sort((a, b) => obtenerTimestampEvento(a) - obtenerTimestampEvento(b));
};



