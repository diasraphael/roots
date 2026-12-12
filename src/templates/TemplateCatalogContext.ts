import { createContext, useContext } from 'react'
import type { TemplateCatalog } from './templateCatalog'

/** Null when this copy of the site has nowhere to share templates. */
export const TemplateCatalogContext = createContext<TemplateCatalog | null>(
  null,
)

/** The templates everyone can see, or null when there is no place for them. */
export function useTemplateCatalog(): TemplateCatalog | null {
  return useContext(TemplateCatalogContext)
}
