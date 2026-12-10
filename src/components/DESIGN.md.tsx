/**
 * MICT EDMS — design system reference (compiled example)
 * ---------------------------------------------------------------------------
 * Not routed anywhere: this file exists so the primitives are type-checked in
 * context and can be copied from. UI rules and tokens are documented in
 * DESIGN.md; this is the code half.
 */

import { useState } from "react";
import Button from "./Button";
import { Card, CardBody, CardFooter, CardHeader } from "./Card";
import { Field, Select, TextInput } from "./Input";
import Badge, { StatusBadge } from "./Badge";
import Modal from "./Modal";

export default function DesignReference() {
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-6 p-8">
      <section className="flex flex-wrap items-center gap-2">
        <Button variant="primary" iconRight={undefined}>
          Primary
        </Button>
        <Button variant="ink">Ink</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="danger">Danger</Button>
        <Button variant="gold">Gold</Button>
        <Button variant="primary" onClick={() => setOpen(true)}>
          Open dialog
        </Button>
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

      {open ? (
        <Modal title="Dialog" onClose={() => setOpen(false)}>
          Dialog body.
        </Modal>
      ) : null}
    </div>
  );
}
