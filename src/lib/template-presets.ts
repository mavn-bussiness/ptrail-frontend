export interface TemplatePreset {
  name: string;
  description: string;
  html_layout: string;
  placeholder_fields: string[];
  required_attachments: string[];
}

export function getLooseMinuteTemplatePreset(): TemplatePreset {
  return {
    name: "Loose Minute",
    description: "A flexible internal memo template for freeform requests and updates.",
    html_layout: `<!DOCTYPE html>
<html>
  <body>
    <h1>{{subject}}</h1>
    <p><strong>To:</strong> {{recipient}}</p>
    <p><strong>From:</strong> {{sender}}</p>
    <p><strong>Date:</strong> {{date}}</p>
    <p><strong>Subject:</strong> {{subject}}</p>
    <hr />
    <p>{{body}}</p>
  </body>
</html>`,
    placeholder_fields: ["subject", "recipient", "sender", "date", "body"],
    required_attachments: ["agenda"],
  };
}
