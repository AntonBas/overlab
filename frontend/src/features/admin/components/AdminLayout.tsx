import clsx from "clsx";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import { useNoIndex } from "../../../hooks/useNoIndex";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { LEAVE_WARNING } from "../../../components/admin/unsavedChanges";
import { ADMIN_SECTIONS } from "./adminSections";
import { UnsavedChangesContext } from "../../../components/admin/unsavedChanges";

export function AdminLayout() {
  const location = useLocation();
  const dirty = useRef(false);
  const [dirtyShown, setDirtyShown] = useState(false);
  const setDirty = useCallback((value: boolean) => {
    dirty.current = value;
    setDirtyShown(value);
  }, []);
  const isDirty = useCallback(() => dirty.current, []);
  const context = useMemo(
    () => ({ setDirty, isDirty, dirty: dirtyShown }),
    [setDirty, isDirty, dirtyShown],
  );

  useNoIndex();

  const menu = useRef<HTMLElement>(null);
  useEffect(() => {
    menu.current
      ?.querySelector(".admin__link--active")
      ?.scrollIntoView?.({ block: "nearest", inline: "center" });
  }, [location.pathname]);

  const current = ADMIN_SECTIONS.find((section) =>
    location.pathname.startsWith(section.to),
  );

  function guard(event: MouseEvent) {
    if (dirty.current && !window.confirm(LEAVE_WARNING)) {
      event.preventDefault();
    }
  }

  return (
    <div className="admin">
      <nav className="admin__menu" aria-label="Admin" ref={menu}>
        <ul>
          {ADMIN_SECTIONS.map((section) => (
            <li key={section.to}>
              <NavLink
                to={section.to}
                onClick={guard}
                className={({ isActive }) =>
                  clsx("admin__link", { "admin__link--active": isActive })
                }
              >
                <section.icon size={16} aria-hidden="true" />
                {section.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <section className="admin__content">
        {current && (
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link to="/admin" onClick={guard}>
              Admin
            </Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{current.label}</span>
          </nav>
        )}
        <UnsavedChangesContext.Provider value={context}>
          <Outlet />
        </UnsavedChangesContext.Provider>
      </section>
    </div>
  );
}
