import { Plus } from "lucide-react";
import { RowAction, RowActions } from "../../../../components/admin/RowActions";
import { useState, type FormEvent } from "react";
import { FormField } from "../../../../components/ui/FormField";
import { ErrorMessage } from "../../../../components/ui/ErrorMessage";
import { PageHeader } from "../../../../components/ui/PageHeader";
import { Spinner } from "../../../../components/ui/Spinner";
import { useFetch } from "../../../../hooks/useFetch";
import { usePageTitle } from "../../../../hooks/usePageTitle";
import type { Patch } from "../../../../types/patch";
import {
  createPatch,
  deletePatch,
  fetchPatches,
  importPatches,
  updatePatch,
} from "../api/patchesAdminApi";
import { ConfirmDialog } from "../../../../components/admin/ConfirmDialog";
import { DataTable } from "../../../../components/admin/DataTable";
import { Drawer } from "../../../../components/admin/Drawer";
import { TextAreaField } from "../../../../components/admin/Fields";
import { StatusMessage } from "../../../../components/admin/StatusMessage";
import { useAdminForm } from "../../../../components/admin/useAdminForm";
import { useSave } from "../../../../components/admin/useSave";
import { formatPatchDate } from "../../../../utils/format";

function toLocalInput(iso: string): string {
  const date = new Date(iso);
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

interface PatchFormProps {
  patch: Patch | null;
  onSaved: () => void;
  onClose: () => void;
}

function PatchForm({ patch, onSaved, onClose }: PatchFormProps) {
  const initial = {
    version: patch?.version ?? "",
    slug: patch?.slug ?? "",
    title: patch?.title ?? "",
    releasedAt: patch ? toLocalInput(patch.releasedAt) : "",
    notes: patch?.notes ?? "",
  };
  const { values, change, save } = useAdminForm(initial);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const releasedAt = new Date(values.releasedAt);
    if (Number.isNaN(releasedAt.getTime())) {
      return;
    }
    const payload = {
      version: values.version.trim(),
      slug: values.slug.trim() === "" ? null : values.slug.trim(),
      title: values.title.trim() === "" ? null : values.title.trim(),
      releasedAt: releasedAt.toISOString(),
      notes: values.notes.trim() === "" ? null : values.notes,
    };
    const saved = await save.run(
      () => (patch ? updatePatch(patch.id, payload) : createPatch(payload)),
      "Patch saved.",
    );
    if (saved) {
      onSaved();
      onClose();
    }
  }

  return (
    <form className="form admin__form" onSubmit={submit}>
      <h2>{patch ? `Edit ${patch.version}` : "New patch"}</h2>
      <FormField
        label="Version"
        name="version"
        required
        value={values.version}
        error={save.fieldErrors.version}
        onChange={(event) => change("version", event.target.value)}
      />
      <FormField
        label="Slug"
        name="slug"
        value={values.slug}
        error={save.fieldErrors.slug}
        hint="Leave empty to generate it from the version."
        onChange={(event) => change("slug", event.target.value)}
      />
      <FormField
        label="Title"
        name="title"
        value={values.title}
        error={save.fieldErrors.title}
        onChange={(event) => change("title", event.target.value)}
      />
      <FormField
        label="Released at"
        name="releasedAt"
        type="datetime-local"
        required
        value={values.releasedAt}
        error={save.fieldErrors.releasedAt}
        onChange={(event) => change("releasedAt", event.target.value)}
      />
      <TextAreaField
        label="Notes"
        name="notes"
        rows={8}
        value={values.notes}
        error={save.fieldErrors.notes}
        onChange={(event) => change("notes", event.target.value)}
      />
      <StatusMessage error={save.error} />
      <div className="form__actions">
        <button type="submit" className="button" disabled={save.saving}>
          Save
        </button>
        <button
          type="button"
          className="button button--ghost"
          onClick={onClose}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

export function PatchesAdminPage() {
  usePageTitle("Admin: patches");
  const patches = useFetch(fetchPatches, []);
  const [editing, setEditing] = useState<Patch | "new" | null>(null);
  const [deleting, setDeleting] = useState<Patch | null>(null);
  const removal = useSave();
  const importing = useSave();

  async function confirmDelete() {
    if (!deleting) {
      return;
    }
    const removed = await removal.run(
      () => deletePatch(deleting.id),
      "Patch deleted.",
    );
    if (removed) {
      patches.reload();
    }
    setDeleting(null);
  }

  async function importFromBlizzard() {
    await importing.run(
      importPatches,
      "Patch import started. New patches appear within a few minutes.",
    );
  }

  return (
    <>
      <PageHeader title="Patches" />
      <StatusMessage error={importing.error} />
      <StatusMessage error={removal.error} />
      {patches.loading && <Spinner label="Loading patches" />}
      {patches.error && (
        <ErrorMessage failure={patches.error} onRetry={patches.reload} />
      )}
      {patches.data && (
        <DataTable
          toolbar={
            <>
              <button
                type="button"
                className="button button--ghost"
                disabled={importing.saving}
                onClick={() => void importFromBlizzard()}
              >
                Import from Blizzard
              </button>
              <button
                type="button"
                className="button"
                onClick={() => setEditing("new")}
              >
                <Plus size={16} aria-hidden="true" />
                New patch
              </button>
            </>
          }
          rows={patches.data}
          rowKey={(patch) => patch.id}
          emptyMessage="No patches yet."
          columns={[
            {
              header: "Version",
              render: (patch) => (
                <span className="nowrap">{patch.version}</span>
              ),
            },
            { header: "Title", render: (patch) => patch.title ?? "" },
            {
              header: "Released",
              render: (patch) => (
                <span className="nowrap">
                  {formatPatchDate(patch.releasedAt)}
                </span>
              ),
            },
            {
              header: "",
              render: (patch) => (
                <RowActions>
                  <RowAction
                    kind="edit"
                    label="Edit"
                    onClick={() => setEditing(patch)}
                  />
                  <RowAction
                    kind="delete"
                    label="Delete"
                    onClick={() => setDeleting(patch)}
                  />
                </RowActions>
              ),
            },
          ]}
        />
      )}
      {editing && (
        <Drawer label="Patch" onClose={() => setEditing(null)}>
          <PatchForm
            key={editing === "new" ? "new" : editing.id}
            patch={editing === "new" ? null : editing}
            onSaved={patches.reload}
            onClose={() => setEditing(null)}
          />
        </Drawer>
      )}
      {deleting && (
        <ConfirmDialog
          title="Delete patch"
          message={`Delete patch ${deleting.version}? This cannot be undone.`}
          busy={removal.saving}
          onConfirm={() => void confirmDelete()}
          onCancel={() => setDeleting(null)}
        />
      )}
    </>
  );
}
