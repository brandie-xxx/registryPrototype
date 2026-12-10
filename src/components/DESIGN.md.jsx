/**
 * MICT EDMS — design system reference
 * ---------------------------------------------------------------------------
 * This file is not rendered. It documents the shared primitives so that UI
 * work coming in from parallel branches stays on-system. Copy the JSX below.
 *
 * Tokens (see src/index.css @theme)
 *   forest  institutional green — primary actions, success
 *   gold    khaki gold accent  — one highlight per screen, never more
 *   ink     slate/ink chrome   — headings, sidebar, high-emphasis buttons
 *   paper   warm neutrals      — app background, raised surfaces, hairlines
 *
 * Typography
 *   font-sans   Inter             UI, tables, labels
 *   font-serif  Source Serif 4    screen titles, letter/document bodies
 *   font-mono   JetBrains Mono    tracking IDs, hashes, IPs
 *   .tabular                      any column of numbers
 *
 * Rules of thumb
 *   · One primary (green) action per view; secondary actions are bordered.
 *   · Cards: rounded-card border-paper-line bg-white shadow-card.
 *   · Never stack two drop shadows on the same surface.
 *   · Status is always expressed with <Badge> / <StatusBadge>, never raw colour.
 *   · Dates go through formatDate / formatDateTime from data/registry.js.
 *   · New copy is written for a civil servant, not for a demo: no "simulate",
 *     no "load admin", no sample/dummy language.
 */

import Button from "../Button";
import { Card, CardBody, CardFooter, CardHeader } from "../Card";
import { Field, Select, TextInput } from "../Input";
import Badge, { StatusBadge } from "../Badge";

export default function DesignReference() {
  return (
    <div className="space-y-6 p-8">
      <section className="flex flex-wrap items-center gap-2">
        <Button variant="primary">Primary</Button>
        <Button variant="ink">Ink</Button>
        <Button variant="secondary" icon={null}>
          Secondary
        </Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="danger">Danger</Button>
        <Button variant="gold">Gold</Button>
      </section>

      <section className="flex flex-wrap items-center gap-2">
        <Badge tone="success">Available</Badge>
        <Badge tone="warning">On loan</Badge>
        <Badge tone="danger">Overdue</Badge>
        <Badge tone="info">Internal</Badge>
        <Badge tone="neutral">Archived</Badge>
        <StatusBadge status="Dispatched" />
      </section>

      <Card className="max-w-lg">
        <CardHeader title="Card title" description="Supporting description." />
        <CardBody className="space-y-4">
          <Field label="Label" htmlFor="ref-input" hint="Optional hint">
            <TextInput id="ref-input" placeholder="Placeholder" />
          </Field>
          <Field label="Select" htmlFor="ref-select">
            <Select id="ref-select">
              <option>Option</option>
            </Select>
          </Field>
        </CardBody>
        <CardFooter>
          <Button variant="ghost">Cancel</Button>
          <Button variant="primary">Confirm</Button>
        </CardFooter>
      </Card>

      {/* Dialogs: render <Modal title="…" onClose={close} footer={…}>…</Modal>
          only while open — see components/Modal.jsx for the full API. */}
      {null}
    </div>
  );
}
