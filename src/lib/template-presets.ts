export interface TemplatePreset {
  id: string;
  name: string;
  category: string;
  description: string;
  html_layout: string;
  placeholder_fields: string[];
  required_attachments: string[];
}

export function getLooseMinuteTemplatePreset(): TemplatePreset {
  return {
    id: "loose-minute",
    name: "Loose Minute",
    category: "Internal Memo",
    description: "A flexible internal memo template for freeform requests, departmental updates, and executive briefings.",
    html_layout: `<h2><strong>INTERNAL MEMORANDUM</strong></h2>
<p><strong>To:</strong> {{recipient}}</p>
<p><strong>From:</strong> {{sender}}</p>
<p><strong>Department:</strong> {{department}}</p>
<p><strong>Date:</strong> {{date}}</p>
<p><strong>Subject:</strong> {{subject}}</p>
<hr />
<h3>1. Background & Justification</h3>
<p>{{background}}</p>
<h3>2. Detailed Proposal / Assessment</h3>
<p>{{proposal_details}}</p>
<h3>3. Action Requested & Next Steps</h3>
<p>{{action_requested}}</p>
<hr />
<p><em>Submitted for formal review and sign-off in accordance with organizational governance policy.</em></p>`,
    placeholder_fields: ["subject", "recipient", "sender", "department", "date", "background", "proposal_details", "action_requested"],
    required_attachments: ["supporting_documentation"],
  };
}

export function getContractTemplatePreset(): TemplatePreset {
  return {
    id: "service-contract",
    name: "Master Services Agreement (MSA)",
    category: "Legal & Contracts",
    description: "Standard commercial vendor and consultant service contract with scope, payment terms, and confidentiality clauses.",
    html_layout: `<h2><strong>MASTER SERVICES AGREEMENT</strong></h2>
<p>This Master Services Agreement is entered into on <strong>{{effective_date}}</strong> by and between <strong>{{organization_name}}</strong> ("Client") and <strong>{{vendor_name}}</strong> ("Service Provider").</p>
<hr />
<h3>1. Scope of Work & Deliverables</h3>
<p>The Service Provider shall execute and deliver the professional services outlined below:</p>
<p>{{scope_of_work}}</p>
<h3>2. Contract Value & Payment Terms</h3>
<p>Total Contract Fee: <strong>{{currency}} {{contract_value}}</strong>.</p>
<p>Payment Schedule: Invoices shall be submitted monthly and settled net <strong>{{payment_terms_days}}</strong> days upon formal sign-off by the designated project authority.</p>
<h3>3. Performance Period & Termination</h3>
<p>This Agreement commences on <strong>{{start_date}}</strong> and terminates on <strong>{{completion_date}}</strong> unless extended by mutual written addendum.</p>
<h3>4. Governing Law & Compliance</h3>
<p>This Agreement shall be governed by and construed in accordance with the laws of <strong>{{jurisdiction}}</strong>.</p>
<hr />
<p><strong>Authorized Signatory for Client:</strong> {{client_signatory_name}} ({{client_signatory_title}})</p>
<p><strong>Authorized Signatory for Vendor:</strong> {{vendor_signatory_name}} ({{vendor_signatory_title}})</p>`,
    placeholder_fields: [
      "effective_date", "organization_name", "vendor_name", "scope_of_work",
      "currency", "contract_value", "payment_terms_days", "start_date", "completion_date",
      "jurisdiction", "client_signatory_name", "client_signatory_title", "vendor_signatory_name", "vendor_signatory_title"
    ],
    required_attachments: ["vendor_registration_certificate", "tax_clearance_certificate", "itemized_quotation"],
  };
}

export function getPurchaseOrderPreset(): TemplatePreset {
  return {
    id: "purchase-order",
    name: "Purchase Requisition & Order",
    category: "Procurement & Finance",
    description: "Official procurement requisition for equipment, consumables, or software licenses with budget allocation and approval gates.",
    html_layout: `<h2><strong>PURCHASE REQUISITION &amp; ORDER</strong></h2>
<p><strong>PO Reference:</strong> {{po_reference}} | <strong>Issue Date:</strong> {{issue_date}}</p>
<p><strong>Requesting Department:</strong> {{department}} | <strong>Project / Budget Code:</strong> {{budget_code}}</p>
<p><strong>Vendor / Supplier:</strong> {{supplier_name}} (Contact: {{supplier_contact}})</p>
<hr />
<h3>Requisition Items</h3>
<table>
  <thead>
    <tr>
      <th><strong>Item Description</strong></th>
      <th><strong>Quantity</strong></th>
      <th><strong>Unit Price</strong></th>
      <th><strong>Total Amount</strong></th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>{{item_1_description}}</td>
      <td>{{item_1_qty}}</td>
      <td>{{item_1_unit_price}}</td>
      <td>{{item_1_total}}</td>
    </tr>
    <tr>
      <td>{{item_2_description}}</td>
      <td>{{item_2_qty}}</td>
      <td>{{item_2_unit_price}}</td>
      <td>{{item_2_total}}</td>
    </tr>
  </tbody>
</table>
<p><strong>Estimated Total Requisition Value: {{currency}} {{total_requisition_amount}}</strong></p>
<hr />
<h3>Delivery &amp; Billing Instructions</h3>
<p>Delivery Location: <strong>{{delivery_location}}</strong> | Delivery Target: <strong>{{target_delivery_date}}</strong></p>
<p>Special Conditions: {{special_instructions}}</p>`,
    placeholder_fields: [
      "po_reference", "issue_date", "department", "budget_code", "supplier_name", "supplier_contact",
      "item_1_description", "item_1_qty", "item_1_unit_price", "item_1_total",
      "item_2_description", "item_2_qty", "item_2_unit_price", "item_2_total",
      "currency", "total_requisition_amount", "delivery_location", "target_delivery_date", "special_instructions"
    ],
    required_attachments: ["proforma_invoice", "budget_approval_memo", "competitive_bids_summary"],
  };
}

export function getOfferLetterPreset(): TemplatePreset {
  return {
    id: "offer-letter",
    name: "Employment Offer Letter",
    category: "Human Resources",
    description: "Standard employment offer detailing position, compensation, reporting lines, and onboarding conditions.",
    html_layout: `<h2><strong>FORMAL OFFER OF EMPLOYMENT</strong></h2>
<p><strong>Date:</strong> {{offer_date}}</p>
<p><strong>Dear {{candidate_name}},</strong></p>
<p>On behalf of <strong>{{organization_name}}</strong>, we are delighted to offer you the position of <strong>{{job_title}}</strong> reporting directly to the <strong>{{reporting_manager_title}}</strong> in our <strong>{{department}}</strong>.</p>
<hr />
<h3>1. Compensation &amp; Benefits</h3>
<p>Your commencing remuneration will be <strong>{{currency}} {{annual_salary}}</strong> per annum, subject to statutory deductions. You will also be entitled to health insurance coverage, pension contributions, and <strong>{{annual_leave_days}}</strong> working days of paid annual leave.</p>
<h3>2. Commencement &amp; Probation</h3>
<p>Your official start date is scheduled for <strong>{{commencement_date}}</strong>. This appointment is subject to satisfactory completion of a <strong>{{probation_period_months}}</strong>-month probationary period.</p>
<h3>3. Acceptance Deadline</h3>
<p>Please review and execute this offer letter by <strong>{{acceptance_deadline}}</strong> to confirm your acceptance.</p>
<hr />
<p>Yours sincerely,</p>
<p><strong>{{hr_director_name}}</strong><br />Director of Human Resources, {{organization_name}}</p>`,
    placeholder_fields: [
      "offer_date", "candidate_name", "organization_name", "job_title", "reporting_manager_title",
      "department", "currency", "annual_salary", "annual_leave_days", "commencement_date",
      "probation_period_months", "acceptance_deadline", "hr_director_name"
    ],
    required_attachments: ["candidate_id_copy", "academic_credentials", "reference_letters"],
  };
}

export const STARTER_TEMPLATE_PRESETS: TemplatePreset[] = [
  getLooseMinuteTemplatePreset(),
  getContractTemplatePreset(),
  getPurchaseOrderPreset(),
  getOfferLetterPreset(),
];
