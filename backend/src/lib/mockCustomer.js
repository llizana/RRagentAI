/**
 * Generador de clientes "mock" (schema 2.0).
 *
 * Cuando preguntan a BUBU por un cliente que no está en el portafolio, se llama
 * a este generador para fabricar un Customer Health History coherente (con un
 * perfil de riesgo aleatorio) + un contrato. Luego se persiste y se le corren
 * los findings, de modo que aparece en el dashboard como cualquier otro cliente.
 *
 * Todo es determinista en estructura (todos los campos que consumen las vistas
 * y la heurística existen) y aleatorio en valores, manteniendo consistencia
 * referencial (invoice ↔ dispute ↔ reading, ticket.related_to, timeline).
 */

const SEGMENTS = ["Industrial", "Commercial", "Manufacturing", "Retail Chain", "Public Sector", "Logistics", "Hospitality"];
const PRODUCTS = ["Electricity Supply", "Gas Supply", "Dual Fuel"];
const RATE_PLANS = ["Industrial Tier A", "Commercial Flex", "Fixed 12M", "Indexed Wholesale"];
const AMS = ["John Smith", "Maria Lopez", "Alex Brown", "Luis Perez", "Sofia Ramirez", "David Chen"];
const ADDRESSES = ["Planta Norte", "Almacén Central", "Sede Corporativa", "Centro Logístico", "Sucursal Sur", "Nave Industrial 4"];

const FIRST_NAMES = ["Carlos", "Ana", "Pedro", "Laura", "Jorge", "Valentina", "Andrés", "Camila", "Ricardo", "Diana", "Felipe", "Natalia", "Miguel", "Claudia", "Roberto"];
const LAST_NAMES  = ["García", "Martínez", "López", "Rodríguez", "González", "Hernández", "Ramírez", "Torres", "Flores", "Díaz", "Morales", "Jiménez", "Vega", "Castro", "Ruiz"];
const EXEC_TITLES = ["Gerente General", "Director de Operaciones", "VP de Operaciones", "CEO", "Director Ejecutivo"];
const BILLING_TITLES = ["Jefe de Finanzas", "Gerente de Facturación", "Controller", "Jefe de Cuentas por Pagar", "Gerente Financiero"];
const OPS_TITLES  = ["Gerente de Operaciones", "Jefe de Planta", "Supervisor de Operaciones", "Coordinador de Operaciones", "Gerente de Suministros"];
const TECH_TITLES = ["Jefe de Mantenimiento", "Supervisor Técnico", "Ing. Instrumentación", "Coordinador de Servicios", "Jefe de Infraestructura"];
const DOMAINS     = ["empresa.com", "corp.net", "group.co", "sa.com", "ltda.co"];

const ri = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
const pick = (a) => a[ri(0, a.length - 1)];

/**
 * Genera contactos deterministas para un cliente dado su seed (customer_id).
 * Usar un seed simple para consistencia entre reinicios.
 */
export function generateContacts(customerId, accountManager) {
  // Seed numérico desde el id para picks consistentes
  const seed = [...String(customerId)].reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const sp = (arr, offset) => arr[(seed + offset) % arr.length];
  const domain = sp(DOMAINS, 0);
  const toEmail = (name) => name.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, ".") + "@" + domain;
  const toPhone = (offset) => `+57 ${300 + ((seed + offset) % 50)}-${String(1000000 + ((seed * offset + 7) % 9000000)).slice(0, 7)}`;

  const exec   = { first: sp(FIRST_NAMES, 1), last: sp(LAST_NAMES, 2) };
  const billing = { first: sp(FIRST_NAMES, 3), last: sp(LAST_NAMES, 4) };
  const ops    = { first: sp(FIRST_NAMES, 5), last: sp(LAST_NAMES, 6) };
  const tech   = { first: sp(FIRST_NAMES, 7), last: sp(LAST_NAMES, 8) };

  return [
    {
      role: "executive_sponsor",
      name: `${exec.first} ${exec.last}`,
      title: sp(EXEC_TITLES, 1),
      department: "Dirección General",
      email: toEmail(`${exec.first} ${exec.last}`),
      phone: toPhone(1),
      reports_to: null,
      notes: "Patrocinador ejecutivo del contrato. Contactar solo en escalaciones críticas o para decisiones de renovación estratégica.",
    },
    {
      role: "billing_contact",
      name: `${billing.first} ${billing.last}`,
      title: sp(BILLING_TITLES, 3),
      department: "Finanzas",
      email: toEmail(`${billing.first} ${billing.last}`),
      phone: toPhone(3),
      reports_to: `${exec.first} ${exec.last}`,
      notes: "Responsable de aprobación de pagos, disputas y notas de crédito. Puede autorizar pagos hasta $50,000; montos mayores requieren firma del sponsor ejecutivo.",
    },
    {
      role: "operations_lead",
      name: `${ops.first} ${ops.last}`,
      title: sp(OPS_TITLES, 5),
      department: "Operaciones",
      email: toEmail(`${ops.first} ${ops.last}`),
      phone: toPhone(5),
      reports_to: `${exec.first} ${exec.last}`,
      notes: "Coordina acceso a instalaciones, lectura de medidores y cortes programados. Punto de contacto para problemas operativos del suministro.",
    },
    {
      role: "technical_contact",
      name: `${tech.first} ${tech.last}`,
      title: sp(TECH_TITLES, 7),
      department: "Mantenimiento / Técnico",
      email: toEmail(`${tech.first} ${tech.last}`),
      phone: toPhone(7),
      reports_to: `${ops.first} ${ops.last}`,
      notes: "Punto de contacto para tickets técnicos, averías de medidor y coordinación de visitas de campo. Primer escalón antes de subir al gerente de operaciones.",
    },
    {
      role: "account_manager",
      name: accountManager,
      title: "Account Manager",
      department: "Ventas / Retención",
      email: toEmail(accountManager),
      phone: toPhone(9),
      reports_to: "Gerente Comercial",
      notes: "Responsable principal de la relación comercial, renovaciones y descuentos de retención. Coordina con todas las áreas del cliente.",
    },
  ];
}
const round = (n, step = 10) => Math.round(n / step) * step;

export function slugify(name) {
  return (
    String(name)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || `cliente-${Date.now()}`
  );
}

function addDays(iso, days) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Últimos n periodos "YYYY-MM" terminando en el mes de asOf. */
function periods(asOf, n = 7) {
  const [y, m] = asOf.slice(0, 7).split("-").map(Number);
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(y, m - 1 - i, 1));
    out.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`);
  }
  return out;
}

/**
 * @param {string} name nombre del cliente
 * @param {string} asOf fecha de corte (por defecto alineada al dataset)
 * @returns {{ id: string, history: object, contract: string }}
 */
export function generateMockHistory(name, asOf = "2026-06-18") {
  const id = slugify(name);
  const code = id.replace(/[^a-z0-9]/g, "").slice(0, 4).toUpperCase() || "CUST";
  const account = `${code}-${ri(100, 999)}`;
  const risk = pick(["low", "medium", "high"]);

  const segment = pick(SEGMENTS);
  const tier = pick(["Tier-1", "Tier-2", "Tier-3"]);
  const product = pick(PRODUCTS);
  const unit = product === "Gas Supply" ? "m3" : "MWh";
  const am = pick(AMS);

  // --- Consumo: tendencia según riesgo ---
  const baseline = round(ri(400, 1600), 10);
  const declinePct = risk === "high" ? ri(30, 45) : risk === "medium" ? ri(15, 25) : ri(0, 8);
  const months = periods(asOf, 7);
  const startV = round(baseline * 1.02);
  const endV = round(baseline * (1 - declinePct / 100));
  const rollup = months.map((p, i) => {
    const f = i / (months.length - 1);
    return { period: p, consumed: round(startV + (endV - startV) * f), reliable: true };
  });
  if (risk === "high") {
    rollup[rollup.length - 2].reliable = false;
    rollup[rollup.length - 1].reliable = false;
    rollup[rollup.length - 1].consumed = null; // sin lectura / medidor dañado
  }

  // Lecturas por medidor principal (cumulativas), espejo del rollup.
  const meterId = `MTR-${code}1`;
  let idx = ri(40000, 120000);
  const readings = rollup.map((r) => {
    const prev = idx;
    const consumed = r.consumed ?? Math.round(baseline * (1 - declinePct / 100));
    idx = prev + consumed;
    const readStatus = r.reliable ? "actual" : r.consumed == null ? "no_read" : "estimated";
    return {
      reading_id: `RD-${meterId}-${r.period}`,
      meter_id: meterId,
      period: r.period,
      start_date: `${r.period}-01`,
      end_date: `${r.period}-28`,
      previous_index: prev,
      current_index: r.consumed == null ? prev : idx,
      consumed: r.consumed,
      expected: round(baseline),
      peak_demand_kw: round(consumed * 0.4, 5),
      read_status: readStatus,
      observations: r.reliable ? [] : [r.consumed == null ? "Sin acceso al medidor" : "Medidor con avería, lectura estimada"],
    };
  });

  // --- Renovación / provisioning ---
  const daysToRenewal = risk === "high" ? ri(120, 210) : risk === "medium" ? ri(200, 330) : ri(300, 600);
  const renewalDate = addDays(asOf, daysToRenewal);
  const noticeDays = 90;

  // --- Contrato ---
  const startDate = addDays(renewalDate, -365);
  const annualValue = round(baseline * ri(900, 1500), 1000);
  const contractId = `CTR-${code}-${renewalDate.slice(0, 4)}`;
  const ratePlan = pick(RATE_PLANS);
  const prevContractId = `CTR-${code}-${startDate.slice(0, 4)}`;

  // --- Facturación: según riesgo ---
  const billMonths = months.slice(-3);
  const price = ri(45, 80);
  const invoices = billMonths.map((p, i) => {
    const consumed = (rollup.find((r) => r.period === p)?.consumed) ?? baseline;
    const amount = round(consumed * price, 100);
    const last = i === billMonths.length - 1;
    const overdue = last && risk !== "low";
    const daysOverdue = overdue ? (risk === "high" ? ri(40, 55) : ri(30, 38)) : 0;
    return {
      invoice_id: `INV-${code}-${p}`,
      issue_date: `${p}-05`,
      due_date: addDays(`${p}-05`, 30),
      amount,
      status: overdue ? "overdue" : "paid",
      paid_date: overdue ? null : addDays(`${p}-05`, ri(10, 28)),
      days_overdue: daysOverdue,
      reading_refs: [`RD-${meterId}-${p}`],
    };
  });
  const overdueInvoice = invoices.find((i) => i.status === "overdue");

  const disputes = [];
  if (risk === "high" && overdueInvoice) {
    disputes.push({
      dispute_id: `DSP-${code}-001`,
      invoice_id: overdueInvoice.invoice_id,
      amount: round(overdueInvoice.amount * 0.6, 100),
      reason: "Cargo por demanda en pico cuestionado",
      charge_type: "demand_charge",
      status: "open",
    });
  }
  const outstanding = (overdueInvoice?.amount ?? 0) + (disputes[0]?.amount ?? 0);
  const avgDelay = risk === "high" ? ri(30, 45) : risk === "medium" ? ri(10, 20) : ri(2, 8);

  // --- Soporte: según riesgo ---
  const tickets = [];
  if (risk === "high") {
    tickets.push({
      ticket_id: `TK-${code}-9001`, subject: "Corte de suministro intermitente", category: "outage", channel: "phone",
      severity: "critical", status: "open", opened_date: `${months.at(-2)}-12`, resolved_date: null,
      sla_target_hours: 4, sla_actual_hours: 36, sla_breached: true,
      related_to: [{ type: "service_point", id: `SP-${code}1` }],
    });
    tickets.push({
      ticket_id: `TK-${code}-9002`, subject: "Disputa de factura sin resolver", category: "billing", channel: "email",
      severity: "critical", status: "open", opened_date: `${months.at(-1)}-03`, resolved_date: null,
      sla_target_hours: 48, sla_actual_hours: 120, sla_breached: true,
      related_to: overdueInvoice ? [{ type: "invoice", id: overdueInvoice.invoice_id }] : [],
    });
  } else if (risk === "medium") {
    tickets.push({
      ticket_id: `TK-${code}-7001`, subject: "Consulta sobre incremento de tarifa", category: "billing", channel: "email",
      severity: "medium", status: "open", opened_date: `${months.at(-1)}-08`, resolved_date: null,
      sla_target_hours: 48, sla_actual_hours: 30, sla_breached: false, related_to: [],
    });
  } else {
    tickets.push({
      ticket_id: `TK-${code}-5001`, subject: "Consulta de factura mensual", category: "billing", channel: "email",
      severity: "low", status: "resolved", opened_date: `${months.at(-2)}-10`, resolved_date: `${months.at(-2)}-11`,
      sla_target_hours: 48, sla_actual_hours: 20, sla_breached: false, related_to: [],
    });
  }
  const csatLast = risk === "high" ? Number((2 + Math.random()).toFixed(1)) : risk === "medium" ? Number((3.2 + Math.random() * 0.6).toFixed(1)) : Number((4.2 + Math.random() * 0.6).toFixed(1));
  const csatTrend = risk === "low" ? "up" : "down";

  // --- Timeline ---
  const customerSince = `${ri(2018, 2021)}-0${ri(1, 9)}-01`;
  const timeline = [
    { event_id: `EVT-${code}-001`, timestamp: `${customerSince}T00:00:00Z`, type: "customer.enrolled", title: "Cliente dado de alta", domain: "Provisioning", severity: "info", impact: "neutral", source: "provisioning_system", actor: "system", status: "completed", related_to: [{ type: "account", id: account }], tags: [] },
    { event_id: `EVT-${code}-002`, timestamp: `${startDate}T00:00:00Z`, type: "contract.renewed", title: `Contrato renovado (${contractId})`, domain: "Provisioning", severity: "info", impact: "neutral", source: "crm", actor: am, status: "completed", related_to: [{ type: "contract", id: contractId }], tags: [] },
  ];
  if (declinePct >= 15) {
    timeline.push({ event_id: `EVT-${code}-010`, timestamp: `${months[3]}-15T00:00:00Z`, type: "consumption.decline_detected", title: "Caída de consumo detectada", domain: "Consumption", severity: "warning", impact: "negative", source: "metering", actor: "system", status: "open", related_to: [{ type: "meter", id: meterId }], tags: ["risk"] });
  }
  if (risk === "high") {
    if (rollup.some((r) => !r.reliable)) timeline.push({ event_id: `EVT-${code}-011`, timestamp: `${months.at(-2)}-20T00:00:00Z`, type: "meter.fault_reported", title: "Falla de medidor reportada", domain: "Consumption", severity: "warning", impact: "negative", source: "field_ops", actor: "technician", status: "open", related_to: [{ type: "meter", id: meterId }], tags: [] });
    if (overdueInvoice) timeline.push({ event_id: `EVT-${code}-012`, timestamp: `${overdueInvoice.issue_date}T00:00:00Z`, type: "billing.dispute_opened", title: "Disputa de factura abierta", domain: "Billing", severity: "warning", impact: "negative", source: "billing_system", actor: "customer", status: "open", related_to: [{ type: "invoice", id: overdueInvoice.invoice_id }], tags: ["dispute"] });
    timeline.push({ event_id: `EVT-${code}-013`, timestamp: `${months.at(-1)}-03T00:00:00Z`, type: "support.critical_ticket", title: "Ticket crítico abierto (avería)", domain: "Support", severity: "critical", impact: "negative", source: "support_desk", actor: "customer", status: "open", related_to: [{ type: "ticket", id: `TK-${code}-9001` }], tags: ["sla"] });
  }
  // Eventos futuros (programados)
  timeline.push({ event_id: `EVT-${code}-090`, timestamp: `${addDays(renewalDate, -noticeDays)}T00:00:00Z`, type: "contract.notice_deadline", title: `Fecha límite de aviso de renovación (${noticeDays}d)`, domain: "Provisioning", severity: "info", impact: "neutral", source: "crm", actor: "system", status: "scheduled", related_to: [{ type: "contract", id: contractId }], tags: ["renewal"] });
  timeline.push({ event_id: `EVT-${code}-091`, timestamp: `${renewalDate}T00:00:00Z`, type: "contract.renewal_due", title: "Vencimiento de contrato / renovación", domain: "Provisioning", severity: "info", impact: "neutral", source: "crm", actor: "system", status: "due", related_to: [{ type: "contract", id: contractId }], tags: ["renewal"] });

  const history = {
    schema_version: "2.0",
    as_of: asOf,
    currency: "USD",
    customer_id: account,
    customer_name: name,
    customer_profile: { segment, account_tier: tier, customer_since: customerSince, account_manager: am },
    contacts: generateContacts(account, am),
    current_contract: { contract_id: contractId, product, rate_plan: ratePlan, start_date: startDate, end_date: renewalDate, annual_value: annualValue },
    contract_history: [
      { contract_id: prevContractId, start_date: addDays(startDate, -365), end_date: startDate, annual_value: round(annualValue * 0.95, 1000), term_months: 12 },
      { contract_id: contractId, start_date: startDate, end_date: renewalDate, annual_value: annualValue, term_months: 12 },
    ],
    domain_health: {
      provisioning: {
        renewal_date: renewalDate,
        days_to_renewal: daysToRenewal,
        auto_renew: risk === "low",
        notice_period_days: noticeDays,
        service_points: [
          { service_point_id: `SP-${code}1`, address: `${pick(ADDRESSES)} - ${segment}`, meters: [{ meter_id: meterId, type: product === "Gas Supply" ? "gas" : "electricity", unit, role: "main" }] },
        ],
      },
      consumption: { unit, billing_cycle: "monthly", baseline_monthly: baseline, readings, rollup_monthly: rollup },
      billing: { currency: "USD", outstanding_balance: outstanding, avg_payment_delay_days: avgDelay, service_credits_owed: risk === "high" ? round(ri(3000, 9000), 500) : 0, invoices, disputes },
      support: { csat_last: csatLast, csat_trend: csatTrend, tickets },
    },
    timeline,
  };

  return { id, history, contract: generateMockContract(name, history) };
}

/** Contrato en markdown simple, consistente con el history. */
export function generateMockContract(name, history) {
  const c = history.current_contract;
  const p = history.domain_health.provisioning;
  return `# Contrato de Suministro — ${name}

**Contrato:** ${c.contract_id}
**Producto:** ${c.product} · **Plan tarifario:** ${c.rate_plan}
**Vigencia:** ${c.start_date} → ${c.end_date}
**Valor anual:** $${c.annual_value.toLocaleString("en-US")}

## Renovación (cláusula R-1)
- Renovación: **${p.renewal_date}**.
- Aviso de no renovación con **${p.notice_period_days} días** de antelación.
- Auto-renovación: **${p.auto_renew ? "sí" : "no"}**.

## Facturación (cláusula B-2)
- Pago neto a 30 días desde la emisión. Mora a partir del día 31.
- Cargos por demanda en pico según lectura del medidor principal.

## Niveles de servicio (cláusula S-3)
- Ticket crítico (corte/avería): respuesta objetivo **4 horas**.
- Incumplimiento de SLA genera crédito de servicio conforme a la política de soporte.

## Restricciones comerciales (cláusula C-4)
- Descuentos de retención requieren aprobación del Account Manager (${history.customer_profile.account_manager}).
`;
}
