import { AppLanguage, LeadSubmissionStatus } from '../types';

function copy(es: boolean) {
  return {
    status: {
      new: es ? 'Nuevo' : 'New',
      in_progress: es ? 'En progreso' : 'In Progress',
      qualified: es ? 'Calificado' : 'Qualified',
      drop: es ? 'Descartado' : 'Drop',
      rejected: es ? 'Rechazado' : 'Rejected'
    } as Record<LeadSubmissionStatus, string>,
    allStatuses: es ? 'Todos los estados' : 'All submission statuses',
    allAccidents: es ? 'Todos los accidentes' : 'All accident types',
    searchLeads: es ? 'Buscar nombre, teléfono, email...' : 'Search name, phone, email...',
    noLeads: es ? 'Aún no hay leads' : 'No leads yet',
    noLeadsFilter: es ? 'Ningún lead coincide con estos filtros.' : 'No leads match these filters.',
    tapNewLead: es ? 'Toca Nuevo lead para agregar el primero.' : 'Tap New lead to add your first contact.',
    newLead: es ? 'Nuevo lead' : 'New lead',
    addLead: es ? 'Agregar lead' : 'Add lead',
    saveLead: es ? 'Guardar lead' : 'Save lead',
    fullName: es ? 'Nombre completo' : 'Full name',
    phone: es ? 'Teléfono' : 'Phone',
    email: es ? 'Email' : 'Email',
    accidentType: es ? 'Tipo de accidente' : 'Type of accident',
    notes: es ? 'Notas' : 'Notes',
    attachments: es ? 'Adjuntos' : 'Attachments',
    notesPlaceholder: es
      ? 'Detalles del caso, seguimiento, idioma…'
      : 'Case details, follow-up, language preference…',
    addPhotos: es ? 'Agregar fotos o PDF' : 'Add photos or PDFs',
    addMorePhotos: es ? 'Agregar más fotos o PDF' : 'Add more photos or PDFs',
    attachmentHint: es
      ? 'Opcional · varios archivos · JPG, PNG, WEBP o PDF · máx. 5MB'
      : 'Optional · multiple files · JPG, PNG, WEBP, or PDF · max 5MB each',
    viewAttachments: es ? 'Ver adjuntos' : 'View attachments',
    viewMore: es ? 'Ver más' : 'View more',
    submissionStatus: es ? 'Estado de envío' : 'Submission status',
    comments: es ? 'Comentarios' : 'Comments',
    addComments: es ? 'Agregar comentarios' : 'Add comments',
    startsComments: es ? 'Inicia comentarios para' : 'Starts comments for',
    firstComment: es ? 'Primer comentario (opcional)' : 'First comment (optional)',
    searchComments: es ? 'Buscar comentarios, lead, teléfono...' : 'Search comments, lead, phone...',
    noComments: es ? 'Aún no hay comentarios' : 'No comments yet',
    noCommentsHint: es
      ? 'Abre un lead y toca Agregar comentarios.'
      : 'Open a lead and tap Add comments to start the thread.',
    commentsGone: es ? 'Estos comentarios ya no están.' : 'These comments are no longer available.',
    commentsStart: es ? 'Los comentarios de' : 'Comments for',
    commentsStartTail: es ? 'empiezan aquí.' : 'start here.',
    commentOn: es ? 'Comentar sobre' : 'Comment on',
    read: es ? 'leídos' : 'read',
    unread: es ? 'no leídos' : 'unread',
    newComments: (count: number) =>
      es
        ? count === 1
          ? '1 comentario nuevo'
          : `${count} comentarios nuevos`
        : count === 1
          ? '1 new comment'
          : `${count} new comments`,
    back: es ? 'Atrás' : 'Back',
    cancel: es ? 'Cancelar' : 'Cancel',
    close: es ? 'Cerrar' : 'Close',
    by: es ? 'por' : 'by',
    all: es ? 'Todos' : 'All',
    pending: es ? 'Pendiente' : 'Pending',
    posted: es ? 'Publicado' : 'Posted',
    revision: es ? 'Revisión' : 'Revision',
    revisionRequested: es ? 'Revisión pedida' : 'Revision Requested',
    lang: es ? 'Idioma' : 'Lang',
    languageRequested: es ? 'Idioma solicitado' : 'Language Requested',
    allMessages: es ? 'Todos los mensajes' : 'All messages',
    flyer: es ? 'Folleto' : 'Flyer',
    flyers: es ? 'Folletos' : 'Flyers',
    personalized: es ? 'Personalizado' : 'Personalized',
    personalizedContent: es ? 'Contenido personalizado' : 'Personalized Content',
    others: es ? 'Otros' : 'Others',
    normal: es ? 'Normal' : 'Normal',
    allCategories: es ? 'Todas las categorías' : 'All categories',
    allMedia: es ? 'Todos los medios' : 'All media',
    images: es ? 'Imágenes' : 'Images',
    videos: es ? 'Videos' : 'Videos',
    textOnly: es ? 'Solo texto' : 'Text Only',
    searchChat: es ? 'Buscar texto, títulos…' : 'Search chat text, titles…',
    searchConversations: es
      ? 'Buscar por asesor o mensaje...'
      : 'Search conversations by marketer or message...',
    clearSearch: es ? 'Limpiar búsqueda' : 'Clear Search',
    clearFilters: es ? 'Limpiar filtros' : 'Clear filters',
    shown: es ? 'mostrados' : 'shown',
    typeMessage: es ? 'Escribe un mensaje...' : 'Type a message...',
    needRevision: es ? 'Necesita revisión' : 'Need Revision',
    markPosted: es ? 'Marcar publicado' : 'Mark as Posted',
    postedAt: es ? 'Publicado' : 'Posted at',
    pendingHint: es
      ? 'Usa el menú ⋮ para compartir, marcar publicado o pedir revisión.'
      : 'Use ⋮ menu to Share, mark Posted, or Need Revision.',
    alerts: es ? 'Alertas' : 'Alerts',
    alertsUnread: es ? 'no leídas · más recientes primero' : 'unread · newest first',
    alertsCaughtUp: es ? 'Todo al día · el historial queda aquí' : 'All caught up · history stays here',
    markAllRead: es ? 'Marcar todo leído' : 'Mark all read',
    noAlerts: es ? 'Sin alertas' : 'No alerts yet',
    openComments: es ? 'Abrir comentarios →' : 'Open comments →',
    openChats: es ? 'Abrir en Mensajes →' : 'Open in Chats →',
    openLeads: es ? 'Abrir en Prospectos →' : 'Open in Leads →',
    openReferrals: es ? 'Abrir referidos →' : 'Open Referrals →',
    openProfile: es ? 'Abrir perfil →' : 'Open Profile →',
    notifNewMessage: es ? 'Nuevo mensaje' : 'New message',
    notifUpdate: es ? 'Mensaje actualizado' : 'Message update',
    notifLead: es ? 'Actualización de lead' : 'Lead update',
    notifComments: es ? 'Comentarios' : 'Comments',
    notifTeam: es ? 'Solicitud de equipo' : 'Team application',
    notifAccount: es ? 'Cuenta' : 'Account',
    notifPosted: es ? 'Publicado' : 'Posted',
    notifRevision: es ? 'Necesita revisión' : 'Need Revision',
    notifReminder: es ? 'Recordatorio' : 'Reminder',
    notifAlert: es ? 'Alerta' : 'Alert',
    period: es ? 'Duración' : 'Duration',
    allTime: es ? 'Todo' : 'All time',
    today: es ? 'Hoy' : 'Today',
    days7: es ? '7 días' : '7 days',
    days30: es ? '30 días' : '30 days',
    thisMonth: es ? 'Este mes' : 'This month',
    marketerOnly: es ? 'Solo para asesores' : 'Marketer view only',
    referralsOnly: es ? 'Referidos solo para asesores' : 'Marketer referrals only',
    youOnboarded: es ? 'Tú registraste' : 'You onboarded',
    downline: es ? 'Equipo' : 'Downline',
    fullNetwork: es ? 'Red completa' : 'Full network',
    searchName: es ? 'Buscar por nombre…' : 'Search by name…',
    noReferrals: es ? 'No hay referidos aquí' : 'No referrals here',
    via: es ? 'Por' : 'Via',
    referredBy: es ? 'Referido por' : 'Referred by',
    yourDirectReferral: es ? 'Tu referido directo' : 'Your direct referral',
    throughYourDirect: es ? 'Por tu directo' : 'Through your direct',
    joinedUsing: es ? 'se unió con el referido de' : 'joined using the referral of',
    referralPath: es ? 'Camino' : 'Path',
    you: es ? 'Tú' : 'You',
    adminOnly: es ? 'Solo administradores' : 'Admin access required',
    viewAll: es ? 'Ver todo →' : 'View all →',
    totalLeads: es ? 'Leads capturados' : 'Total leads captured',
    noLeadsCaptured: es ? 'Aún no hay leads.' : 'No leads captured yet.',
    noNotPosted: es ? 'Nada en revisión.' : 'No not-posted items yet.',
    noCreatives: es ? 'Aún no hay creativos.' : 'No creatives sent yet.',
    upcoming: es ? 'Próximos' : 'Upcoming',
    sent: es ? 'Enviados' : 'Sent',
    cancelled: es ? 'Cancelados' : 'Cancelled',
    scheduled: es ? 'Programado' : 'Scheduled',
    scheduleNew: es ? 'Programar nuevo' : 'Schedule new',
    nothingScheduled: es ? 'Nada programado.' : 'Nothing scheduled yet.',
    scheduledSends: es ? 'envíos programados' : 'scheduled sends',
    returnChats: es ? 'Volver a conversaciones' : 'Return to Conversations',
    calendarAdminOnly: es
      ? 'Solo los administradores gestionan el calendario.'
      : 'Only administrators can manage the content calendar.',
    cancelledNote: es ? 'Cancelado — no se enviará' : 'Cancelled — will not send',
    preview: es ? 'Vista previa' : 'Preview',
    composer: es ? 'Redactar' : 'Compose',
    tomorrow: es ? 'Mañana' : 'Tomorrow',
    conversation: es ? 'Conversación' : 'Conversation',
    viewDetails: es ? 'Ver detalles' : 'View Details',
    viewProfile: es ? 'Ver perfil' : 'View Profile',
    alertsActivity: es ? 'Alertas y actividad' : 'Alerts & Activity',
    send: es ? 'Enviar' : 'Send',
    marketer: es ? 'Asesor' : 'Marketer',
    waitingApproval: es ? 'En espera de aprobación del cliente.' : 'Waiting for client approval.',
    totalResponses: es ? 'Respuestas totales' : 'Total responses',
    ofReceived: es ? 'de' : 'of',
    received: es ? 'recibidos' : 'received',
    responsePct: es ? '% de respuesta' : 'Response %',
    vsReceived: es ? 'sobre el total recibido' : 'vs total received',
    byStatus: es ? 'Por estado · toca para abrir en Mensajes' : 'By status · tap to open in Chat',
    accidentBreakdown: es ? 'Tipos de accidente' : 'Accident type breakdown',
    tapCategory: es ? 'Toca una categoría para abrir en Mensajes' : 'Tap a category to open in Chat',
    contentMix: es ? 'Mezcla de contenido' : 'Content Category Distribution',
    replayHint: es
      ? 'Repite los consejos de Mensajes. Abre las otras pestañas una vez para su recorrido.'
      : 'Replay Chats tips — open other tabs once for their first-visit tour'
  };
}

export type UiCopy = ReturnType<typeof copy>;

export function L(lang: AppLanguage | undefined): UiCopy {
  return copy(lang === 'es');
}

const PHRASES: [string, string][] = [
  ['Weekly Social Media Creatives — 3 flyers ready to review and post.', 'Weekly Social Media Creatives — 3 folletos listos para revisar y publicar.'],
  ['Admin revised caption copy on an earlier deliverable. Open Chats to review.', 'El admin revisó el texto de una entrega anterior. Abre Mensajes para verlo.'],
  ['Maria Lopez moved to In Progress by operations.', 'Maria Lopez pasó a En progreso por operaciones.'],
  ['A marketer joined using your referral. Track them under Referrals.', 'Un asesor se unió con tu referido. Síguelo en Referidos.'],
  ['Admin sent Weekly Social Media Creatives — try Mark as Posted on the tour.', 'El admin envió Weekly Social Media Creatives — prueba Marcar publicado en el recorrido.'],
  ['Alex Rivera is marked New — open Leads to manage.', 'Alex Rivera está marcado como Nuevo — abre Prospectos para gestionarlo.'],
  ['Raphael delivered Weekly Social Media Creatives awaiting posting decision.', 'Raphael entregó Weekly Social Media Creatives en espera de decisión de publicación.'],
  ['Webinar announcement banner marked Need Revision (Approval Pending).', 'El banner del webinar fue marcado: necesita revisión (aprobación pendiente).'],
  ['Flash Promo - Special Edition marked as Posted.', 'Flash Promo - Special Edition marcado como publicado.'],
  ['Sarah delivered VIP Early Access Flyer awaiting posting decision.', 'Sarah entregó el folleto VIP en espera de decisión de publicación.'],
  ['Lead status updated', 'Estado del lead actualizado'],
  ['Comments started for', 'Comentarios iniciados para'],
  ['Lead comment', 'Comentario del lead'],
  ['started comments for', 'inició comentarios para'],
  ['sent an attachment', 'envió un adjunto'],
  ['sent 1 attachment', 'envió 1 adjunto'],
  ['Content Marked as Posted', 'Contenido marcado como publicado'],
  ['Content Verified as Posted', 'Contenido verificado como publicado'],
  ['Marked Need Revision', 'Marcado: necesita revisión'],
  ['New Personalized Message', 'Nuevo mensaje personalizado'],
  ['New Message', 'Nuevo mensaje'],
  ['Language request submitted', 'Solicitud de idioma enviada'],
  ['Language request', 'Solicitud de idioma'],
  ['Account Approved', 'Cuenta aprobada'],
  ['Registration Not Approved', 'Registro no aprobado'],
  ['Welcome to Alfa', 'Bienvenido a Alfa'],
  ['Action Required: 3 New Flyers', 'Acción requerida: 3 folletos nuevos'],
  ['Action Required: VIP Early Access Flyer', 'Acción requerida: folleto VIP'],
  ['New content from Admin', 'Nuevo contenido del admin'],
  ['Message updated', 'Mensaje actualizado'],
  ['Team member registered', 'Miembro del equipo registrado'],
  ['New flyers for Tour', 'Nuevos folletos del recorrido'],
  ['Lead update', 'Actualización de lead'],
  ['Submission status updated', 'Estado de envío actualizado'],
  ['Comment status updated', 'Estado del comentario actualizado'],
  ['TKT-1001 updated', 'TKT-1001 actualizado'],
  ['CMT-1001 updated', 'CMT-1001 actualizado'],
  ['In Progress', 'En progreso'],
  ['Qualified', 'Calificado'],
  ['Rejected', 'Rechazado'],
  ['Need Revision', 'Necesita revisión'],
  ['is now', 'ahora está'],
  ['Posted', 'Publicado'],
  ['Pending', 'Pendiente'],
  ['Drop', 'Descartado'],
  ['New', 'Nuevo']
];

/** Translate known labels inside stored alert titles and descriptions. */
export function localizePhrase(text: string | undefined, lang: AppLanguage | undefined): string {
  if (!text) return '';
  if (lang !== 'es') return text;
  let out = text;
  for (const [en, es] of PHRASES) {
    if (out.includes(en)) out = out.split(en).join(es);
  }
  return out;
}
