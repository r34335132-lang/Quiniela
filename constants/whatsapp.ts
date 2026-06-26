import type { QuinielaCreateRequest } from "./types";

export const WHATSAPP_ADMIN_NUMBER = "524424096826";

const QUINIELA_TYPE_LABELS: Record<string, string> = {
  general: "General",
  privada: "Privada",
  corporativa: "Corporativa",
  amigos: "Amigos",
};

export function buildQuinielaWhatsAppMessage(request: QuinielaCreateRequest): string {
  const lines = [
    "🏆 *Nueva solicitud de Quiniela*",
    "",
    `👤 *Organizador:* ${request.organizerName}`,
    `📋 *Nombre:* ${request.name}`,
    `🏟 *Torneo:* ${request.tournamentName}`,
    `👥 *Participantes estimados:* ${request.estimatedParticipants}`,
    `📌 *Tipo:* ${QUINIELA_TYPE_LABELS[request.quinielaType] ?? request.quinielaType}`,
  ];

  if (request.externalCost) {
    lines.push(`💬 *Cuota acordada (fuera de app):* ${request.externalCost}`);
  }
  if (request.physicalPrizes) {
    lines.push(`🎁 *Premios físicos:* ${request.physicalPrizes}`);
  }

  lines.push(
    `📅 *Fecha de inicio:* ${request.startDate}`,
  );

  if (request.comments) {
    lines.push(`📝 *Comentarios:* ${request.comments}`);
  }

  lines.push(
    "",
    "Solicito la revisión y activación de esta quiniela.",
    "Gracias.",
  );

  return lines.join("\n");
}

export function getWhatsAppUrl(message: string): string {
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${WHATSAPP_ADMIN_NUMBER}?text=${encoded}`;
}

export const DISCLAIMER_TEXT =
  "Esta aplicación es independiente y no está afiliada, patrocinada ni respaldada por ninguna liga, club o marca deportiva oficial.";

export const RETO_PERFECTO_DISCLAIMER =
  "El premio del Reto Perfecto es definido y entregado por la organización fuera de la app.";
