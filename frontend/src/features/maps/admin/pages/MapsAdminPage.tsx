import { RowAction, RowActions } from "../../../../components/admin/RowActions";
import { useState, type FormEvent } from "react";
import { ErrorMessage } from "../../../../components/ui/ErrorMessage";
import { ModeIcon } from "../../../../components/ui/ModeIcon";
import { PageHeader } from "../../../../components/ui/PageHeader";
import { Spinner } from "../../../../components/ui/Spinner";
import { Thumbnail } from "../../../../components/ui/Thumbnail";
import { matchesName } from "../../../../utils/search";
import { useFetch } from "../../../../hooks/useFetch";
import { usePageTitle } from "../../../../hooks/usePageTitle";
import { MAP_MODE_LABELS } from "../../../../utils/format";
import type { GameMap, MapMode } from "../../../../types/map";
import {
  fetchAdminMaps,
  removeMapImage,
  updateMap,
  uploadMapImage,
} from "../api/mapsAdminApi";
import { DataTable } from "../../../../components/admin/DataTable";
import { TableSearch } from "../../../../components/admin/TableSearch";
import { Drawer } from "../../../../components/admin/Drawer";
import { SelectField } from "../../../../components/admin/Fields";
import { ImageUploadField } from "../../../../components/admin/ImageUploadField";
import { StatusMessage } from "../../../../components/admin/StatusMessage";
import { useAdminForm } from "../../../../components/admin/useAdminForm";

const MODES: MapMode[] = [
  "CONTROL",
  "ESCORT",
  "HYBRID",
  "PUSH",
  "FLASHPOINT",
  "CLASH",
];

function MapForm({
  map,
  onSaved,
  onClose,
}: {
  map: GameMap;
  onSaved: () => void;
  onClose: () => void;
}) {
  const { values, change, save } = useAdminForm({ mode: map.mode ?? "" });
  const { mode } = values;

  async function submit(event: FormEvent) {
    event.preventDefault();
    const saved = await save.run(
      () =>
        updateMap(map.slug, {
          mode: mode === "" ? null : (mode as MapMode),
        }),
      "Map saved.",
    );
    if (saved) {
      onSaved();
    }
  }

  return (
    <form className="form admin__form" onSubmit={submit}>
      <h2>Edit {map.name}</h2>
      <SelectField
        label="Mode"
        name="mode"
        value={mode}
        error={save.fieldErrors.mode}
        onChange={(event) => change("mode", event.target.value)}
      >
        <option value="">Unknown</option>
        {MODES.map((value) => (
          <option key={value} value={value}>
            {MAP_MODE_LABELS[value]}
          </option>
        ))}
      </SelectField>
      <ImageUploadField
        label="Image"
        imageUrl={map.imageUrl}
        onUpload={async (file) => {
          await uploadMapImage(map.slug, file);
          onSaved();
        }}
        onRemove={async () => {
          await removeMapImage(map.slug);
          onSaved();
        }}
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
          Close
        </button>
      </div>
    </form>
  );
}

export function MapsAdminPage() {
  usePageTitle("Admin: maps");
  const maps = useFetch(fetchAdminMaps, []);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const selected = maps.data?.find((map) => map.slug === editing) ?? null;

  return (
    <>
      <PageHeader
        title="Maps"
        actions={
          <TableSearch
            label="Search maps"
            value={search}
            onChange={setSearch}
          />
        }
      />
      {maps.loading && <Spinner label="Loading maps" />}
      {maps.error && (
        <ErrorMessage failure={maps.error} onRetry={maps.reload} />
      )}
      {maps.data && (
        <DataTable
          rows={maps.data}
          rowKey={(map) => map.slug}
          pageSize={15}
          query={search}
          matches={(map, query) => matchesName(map.name, query)}
          columns={[
            {
              header: "Name",
              render: (map) => (
                <span className="admin__name">
                  <Thumbnail url={map.imageUrl} width={48} height={27} />
                  {map.name}
                </span>
              ),
            },
            {
              header: "Mode",
              render: (map) =>
                map.mode ? (
                  <span className="admin__mode">
                    <ModeIcon mode={map.mode} />
                    {MAP_MODE_LABELS[map.mode]}
                  </span>
                ) : (
                  "Unknown"
                ),
            },
            {
              header: "",
              render: (map) => (
                <RowActions>
                  <RowAction
                    kind="edit"
                    label="Edit"
                    onClick={() => setEditing(map.slug)}
                  />
                </RowActions>
              ),
            },
          ]}
        />
      )}
      {selected && (
        <Drawer label="Edit map" onClose={() => setEditing(null)}>
          <MapForm
            key={selected.slug}
            map={selected}
            onSaved={maps.reload}
            onClose={() => setEditing(null)}
          />
        </Drawer>
      )}
    </>
  );
}
