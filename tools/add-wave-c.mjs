// One-off: adds the Wave C epic (rename Bill->Ticket, warehouses, points, vendors, staff, discounts, returns). Usage: node tools/add-wave-c.mjs
import fs from 'node:fs';
const existing = fs.readdirSync('tickets').filter(f => /^T-\d+\.md$/.test(f)).map(f => +f.slice(2, 6));
let next = Math.max(...existing) + 1;
const id = () => 'T-' + String(next++).padStart(4, '0');
const S = 'S8', START = '2027-04-05', DUE = '2027-05-14';
const write = (o) => {
  const fm = ['---', `id: ${o.id}`, `type: ${o.type}`, `module: ${o.module}`, `parent: ${o.parent ?? '-'}`, `title: "${o.title}"`, `priority: ${o.priority ?? 'P1'}`, 'status: Todo', 'percent_complete: 0',
    `estimate_hours: ${o.hours ?? 0}`, `sprint: ${S}`, `start: ${START}`, `due: ${DUE}`, `depends_on: [${(o.deps ?? []).join(', ')}]`, 'blocked: false', `labels: [${o.type}${o.label ? ', ' + o.label : ''}]`, 'assignee: unassigned', '---'].join('\n');
  let body = `\n# ${o.id} — ${o.title}\n\n${o.intro ?? ''}\n`;
  if (o.type === 'epic') body += '\n## Stories\n\n' + o.kids.map(k => `- [${k.id}](${k.id}.md) ${k.title} (Todo, ${k.hours} h)`).join('\n') + '\n';
  if (o.type === 'story') { body += '\n## Acceptance criteria\n\n' + o.criteria.map(c => `- [ ] ${c}`).join('\n') + '\n\n## Tasks\n\n' + o.kids.map(k => `- [${k.id}](${k.id}.md) ${k.title} (Todo, ${k.hours} h)`).join('\n') + '\n'; }
  if (o.type === 'task') body += `\nPart of [${o.parent}](${o.parent}.md).\n\n## Subtasks\n\n` + o.subs.map(c => `- [ ] ${c}`).join('\n') + '\n';
  fs.writeFileSync(`tickets/${o.id}.md`, fm + body);
};
const stories = [
  { m: 'BIL', t: 'Rename Bill to Ticket and Bill line to Order everywhere', intro: 'A sale is a Ticket and each line on it is an Order. Applies to screens, receipts, reports, API addresses, code, database tables, permissions and tests. The project progress screen currently uses the name Tickets, so it is renamed to Project board first.',
    criteria: ['The project progress screen, its route, API and permission are renamed to Project board so that Ticket is free for sales', 'Tables Bills, BillLines, BillPayments, BillNumberCounters and ShiftBills become Tickets, TicketOrders, TicketPayments, TicketNumberCounters and ShiftTickets by a data-keeping migration', 'API addresses /api/bills become /api/tickets; permissions Bills.* and Billing.* keep their meaning under Tickets.* with existing role assignments migrated', 'Screens, menus, receipts, reports and exports say Ticket and Order; new numbers start with TKT, old BILL numbers stay valid and searchable', 'Older backups still restore and the offline sync accepts bills from devices running the old version', 'All tests, the browser suite and the SQL Server checks pass'],
    tasks: [
      ['Rename the project progress screen to Project board', 6, 'API', ['Controller, service, route, menu item and permission renamed (Tickets.Read becomes ProjectBoard.Read) with role data migrated', 'UI screen, service, models, specs and e2e spec renamed', 'Docs and API reference updated']],
      ['Rename the sales entities, tables and migration — API', 14, 'API', ['Entities, DbSets, configurations and repositories renamed (Bill to Ticket, BillLine to TicketOrder)', 'Additive idempotent migration that renames tables, columns, indexes and constraints and keeps all data', 'Permissions Bills.* and Billing.* migrated to Tickets.* in role and user assignments', 'Ticket number prefix TKT for new tickets; old BILL numbers still found by search and print', 'Offline sync, reports, returns, credit and shift hooks follow the new names']],
      ['Rename API addresses and DTOs — API', 8, 'API', ['Routes /api/bills to /api/tickets, DTOs and view models renamed', 'Old /api/bills routes answer with a redirect or alias for one release so devices in the field keep working', 'API reference regenerated and the unprotected-endpoint test still passes']],
      ['Rename screens, receipts and reports — UI', 12, 'UI', ['Billing, bill history, bill detail, returns, held bills, receipts and print templates say Ticket and Order', 'Services, models, routes, menu items, permissions constants and specs renamed', 'Reports, exports and dashboard cards use the new words', 'E2E specs updated']],
      ['Rename — QA and data safety', 10, 'QA', ['Full API suite, UI suite and browser suite pass', 'Migration run on SQL Server (compat 100) on a database with existing bills keeps every row, number and payment', 'Restore of a backup taken before the rename works', 'Search by an old BILL number and a new TKT number both work']],
    ] },
  { m: 'BRN', t: 'Warehouses inside a branch', intro: 'A branch can have several warehouses. Stock is kept per warehouse. Tickets draw from the branch default warehouse; transfers work between warehouses of one branch and across branches.',
    criteria: ['A branch has one or more warehouses and exactly one default; existing stock moves into a default warehouse per branch', 'Stock, movements, batches and low-stock figures are per warehouse and roll up per branch', 'Tickets draw from the default warehouse; the cashier may pick another warehouse when allowed', 'Transfers work between any two warehouses', 'Reports show per warehouse, per branch and all'],
    tasks: [
      ['Warehouses — data and API', 18, 'API', ['Warehouses table, default flag, migration that creates a default warehouse per branch and moves existing stock', 'Stock service, movements, batches and counters keyed by warehouse', 'Warehouse CRUD and permissions', 'Transfers between warehouses (same branch and across branches)']],
      ['Warehouses — screens', 12, 'UI', ['Warehouses screen under each branch', 'Stock, adjustments, transfers and low stock show and filter by warehouse', 'Ticket screen warehouse picker where allowed']],
      ['Warehouses — QA', 10, 'QA', ['Concurrency, negative stock and transfer tests per warehouse', 'Migration keeps every stock quantity and movement', 'Reports roll up correctly']],
    ] },
  { m: 'CRD', t: 'Customer loyalty points', intro: 'Customers earn points on tickets and can redeem them as a discount. Rules are settings: points per amount spent, value of a point, minimum redeem, expiry.',
    criteria: ['Points are earned when a ticket is finalised and reversed when it is returned or cancelled', 'Points can be redeemed as payment on a ticket, with a manager limit', 'Customer screen and receipt show the balance; a points ledger lists every change', 'Rules are settings with safe defaults and optional expiry'],
    tasks: [
      ['Points — data and API', 16, 'API', ['Points ledger, customer balance, settings, migration', 'Earn on finalise; reverse on return and cancel; redeem as a payment method with limits', 'Expiry job (optional) and adjust-by-manager endpoint with audit']],
      ['Points — screens and receipt', 10, 'UI', ['Customer screen balance and ledger', 'Redeem points at payment; balance and points earned on the receipt', 'Points settings screen']],
      ['Points — QA', 8, 'QA', ['Earn, redeem, return, cancel and expiry rules incl. rounding', 'Concurrent redeem cannot go below zero', 'Permissions and audit']],
    ] },
  { m: 'SET', t: 'Navigation layout improvements', intro: 'A Navigation Layout page already exists (add group, drag pages into groups, delete, save). This story adds what is missing: rename a group, group icons, and reorder groups, with a live preview.',
    criteria: ['A group can be renamed and given an icon', 'Groups and pages can be reordered; preview shows the real sidebar', 'Changes apply per role or for everyone and Reset restores the default'],
    tasks: [
      ['Navigation layout — rename, icons, reorder — UI and API', 10, 'UI', ['Rename group and pick an icon', 'Reorder groups and pages with live preview', 'Per-role layout if the existing API supports it, otherwise for everyone', 'Specs and e2e']],
    ] },
  { m: 'PO', t: 'Vendor management: invoices, payments and returns', intro: 'Proper vendor management: what we owe each supplier, supplier invoices, payments to suppliers and returns of goods to a supplier.',
    criteria: ['Receiving a purchase order creates a payable for the supplier; a supplier invoice can be recorded and matched', 'Payments to a supplier (cash, bank, cheque) reduce the balance; every change is in a supplier ledger', 'Goods can be returned to a supplier, reducing stock and the payable', 'Reports: payables, supplier statement, ageing'],
    tasks: [
      ['Vendor ledger, invoices and payments — API', 18, 'API', ['Supplier ledger, invoice, payment and return tables with migration', 'Payable on receive; invoice recording; payments with methods; cheque status', 'Purchase return to supplier that posts stock out and reduces the balance', 'Payables, statement and ageing reports; permissions; audit']],
      ['Vendor screens', 14, 'UI', ['Supplier screen with balance, statement and actions', 'Record invoice, payment and return screens', 'Payables and ageing reports']],
      ['Vendor — QA', 10, 'QA', ['Balances stay exact under concurrent payments', 'Returns cannot exceed received quantity', 'Permissions, audit and SQL Server run']],
    ] },
  { m: 'ACC', t: 'Staff management: staff, salary and advances', intro: 'Staff records separate from login users, monthly salary, advances that are deducted from salary, and a salary slip. Attendance can follow later.',
    criteria: ['A staff member has name, role, join date, pay type and amount and may be linked to a login user', 'Advances are recorded and deducted from the next salary according to a rule', 'A payroll run for a month produces a salary slip per staff member and a payment record', 'Reports: payroll summary and advance balances'],
    tasks: [
      ['Staff, salary and advances — API', 18, 'API', ['Staff, advance, payroll run and slip tables with migration', 'Advance create and repayment rules; payroll calculation with deductions', 'Salary payment recorded as an expense in cash closing when paid in cash', 'Permissions, audit and reports']],
      ['Staff screens', 14, 'UI', ['Staff list and form; advances screen', 'Payroll run screen and printable slip', 'Payroll and advance reports']],
      ['Staff — QA', 10, 'QA', ['Payroll arithmetic, deductions and rounding', 'Advance cannot exceed the allowed limit', 'Permissions, audit and SQL Server run']],
    ] },
  { m: 'BIL', t: 'Discounts on the ticket and per product', intro: 'A cashier can give a manual discount on a line or on the whole ticket (percent or amount) up to a limit; above the limit a manager approves. Product discounts stay and can be adjusted on the ticket line within limits.',
    criteria: ['Line and whole-ticket discounts, percent or amount, with a cashier limit and manager approval above it', 'Product discount shows on the line and can be changed within the limit', 'Every manual discount is in the audit log, on the receipt and in the Discounts report', 'Totals, tax-free rounding and returns stay correct after discounts'],
    tasks: [
      ['Manual discounts — API', 14, 'API', ['Ticket and line discount fields used and validated', 'Limit settings and override gate above the limit', 'Return refunds use the discounted price; audit and report data']],
      ['Manual discounts — ticket screen', 10, 'UI', ['Discount control on a line and on the ticket with percent or amount', 'Manager approval prompt above the limit', 'Receipt shows the discounts']],
      ['Discounts — QA', 8, 'QA', ['Rounding, stacking with product discount, return of a discounted line', 'Limits and approval, audit entries', 'Browser flow']],
    ] },
  { m: 'RET', t: 'Return option on the ticket screen', intro: 'Returns exist as a separate flow. Add a Return action directly on the ticket screen and in ticket history (find the ticket, pick orders and quantities, choose cash back, credit or points), plus quick return without a ticket under a manager limit.',
    criteria: ['Return can be started from the ticket screen and from ticket history', 'Return by cash, store credit or points; stock goes back (or to damaged)', 'Return without the original ticket is allowed only with manager approval', 'Receipt for the return'],
    tasks: [
      ['Return from the ticket screen — API and UI', 14, 'UI', ['Return action on ticket screen and history', 'Refund methods incl. points and store credit; restock or damaged', 'Return without a ticket under manager approval', 'Return receipt']],
      ['Returns — QA', 8, 'QA', ['Quantities cannot exceed what was sold including previous returns', 'Refund, stock and points reversal are exact', 'Browser flow']],
    ] },
];
const epic = { id: id(), type: 'epic', module: 'BIL', title: 'Wave C: Tickets, warehouses, points, vendors, staff, discounts and returns', hours: 0, intro: 'Requested after delivery: rename Bill to Ticket and Bill line to Order everywhere, warehouses inside branches, customer points, navigation layout improvements, vendor management, staff management, manual discounts and a return option on the ticket screen.', kids: [], deps: [], priority: 'P1' };
const out = [];
for (const s of stories) {
  const st = { id: id(), type: 'story', module: s.m, parent: epic.id, title: s.t, intro: s.intro, criteria: s.criteria, kids: [], hours: 0 };
  for (const [title, hours, label, subs] of s.tasks) { const t = { id: id(), type: 'task', module: s.m, parent: st.id, title, hours, label: label.toLowerCase(), subs }; st.kids.push(t); st.hours += hours; out.push(t); }
  epic.kids.push(st); epic.hours += st.hours; out.push(st);
}
out.push(epic); out.forEach(write);
console.log('created', out.length, 'tickets from', epic.id, 'epic; ids up to', 'T-' + String(next - 1).padStart(4, '0'));
