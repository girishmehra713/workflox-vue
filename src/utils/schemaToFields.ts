import { z } from 'zod'

export type FieldType = 'text' | 'number' | 'select' | 'textarea' | 'keyvalue' | 'checkbox'

export interface FieldDescriptor {
  name: string
  label: string
  type: FieldType
  required: boolean
  placeholder?: string
  description?: string
  options?: { label: string; value: string }[]
  defaultValue?: unknown
}

function getZodDef(schema: any): any {
  return schema?._zod?.def ?? schema?.def ?? {}
}

function getZodType(schema: any): string {
  return getZodDef(schema).type ?? ''
}

/**
 * Introspect a Zod v4 object schema to produce field descriptors for dynamic form rendering.
 */
export function schemaToFields(schema: z.ZodObject<z.ZodRawShape>): FieldDescriptor[] {
  const shape = schema.shape
  const fields: FieldDescriptor[] = []

  for (const [name, fieldSchema] of Object.entries(shape)) {
    const field = parseZodField(name, fieldSchema as z.ZodType)
    if (field) fields.push(field)
  }

  return fields
}

function parseZodField(name: string, schema: z.ZodType): FieldDescriptor | null {
  let current: any = schema
  let required = true
  let defaultValue: unknown
  let description: string | undefined

  // Grab description from the top level
  description = current.description ?? undefined

  // Unwrap optional
  if (getZodType(current) === 'optional') {
    required = false
    current = getZodDef(current).innerType
  }

  // Unwrap default
  if (getZodType(current) === 'default') {
    defaultValue = getZodDef(current).defaultValue
    current = getZodDef(current).innerType
  }

  // If description wasn't on outer, check inner
  if (!description && current.description) {
    description = current.description
  }

  const label = name
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (s) => s.toUpperCase())
    .replace(/_/g, ' ')
    .trim()

  const typeName = getZodType(current)

  // String
  if (typeName === 'string') {
    const format = current.format ?? null
    const isUrl = format === 'url'
    const isEmail = format === 'email'

    return {
      name,
      label,
      type: 'text',
      required,
      placeholder: isUrl ? 'https://...' : isEmail ? 'user@example.com' : undefined,
      description,
      defaultValue,
    }
  }

  // Number
  if (typeName === 'number') {
    return {
      name,
      label,
      type: 'number',
      required,
      description,
      defaultValue,
    }
  }

  // Boolean
  if (typeName === 'boolean') {
    return {
      name,
      label,
      type: 'checkbox',
      required: false,
      description,
      defaultValue: defaultValue ?? false,
    }
  }

  // Enum
  if (typeName === 'enum') {
    const entries = getZodDef(current).entries ?? {}
    const values = Object.keys(entries)
    return {
      name,
      label,
      type: 'select',
      required,
      description,
      options: values.map((v) => ({ label: v, value: v })),
      defaultValue,
    }
  }

  // Record (for key-value like headers)
  if (typeName === 'record') {
    return {
      name,
      label,
      type: 'keyvalue',
      required,
      description,
      defaultValue: defaultValue ?? {},
    }
  }

  // Array
  if (typeName === 'array') {
    return {
      name,
      label,
      type: 'keyvalue',
      required,
      description,
      defaultValue: defaultValue ?? [],
    }
  }

  // Fallback to text
  return {
    name,
    label,
    type: 'text',
    required,
    description,
    defaultValue,
  }
}
