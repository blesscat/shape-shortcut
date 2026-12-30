<script lang="ts">
  import { translate } from '../../../../i18n'
  import ParameterField from '../ParameterField.svelte'
  import type { ComponentPanelProps } from '../types'
  import {
    TILT_BIN_CHOICE_OPTIONS,
    tiltBinChoiceDescriptionKeyFor,
    tiltBinRawValueFor,
    type TiltBinChoiceKey,
  } from './tilt-bin-parameters'

  let {
    locale,
    rawParameters,
    fieldErrors,
    onInputChange,
    fieldKey,
    labelKey,
    disabled = false,
    disabledHintKey,
  }: ComponentPanelProps & {
    fieldKey: TiltBinChoiceKey
    labelKey: string
    disabled?: boolean
    disabledHintKey?: string
  } = $props()

  let label = $derived(translate(locale, labelKey))
  let value = $derived(tiltBinRawValueFor(rawParameters, fieldKey))
  let descriptionKey = $derived(
    tiltBinChoiceDescriptionKeyFor(fieldKey, rawParameters),
  )
  let hintId = $derived(`${fieldKey}-hint`)
  let errorId = $derived(`${fieldKey}-error`)
  let describedBy = $derived(describedByFor(hintId, errorId))

  /** The hint always describes the select; a shown error is read after it. */
  function describedByFor(hint: string, error: string): string {
    if (!fieldErrors[fieldKey]) return hint
    return `${hint} ${error}`
  }

  function handleChange(event: Event): void {
    if (!(event.currentTarget instanceof HTMLSelectElement)) return
    onInputChange(fieldKey, event.currentTarget.value)
  }
</script>

<ParameterField {locale} {label} error={fieldErrors[fieldKey]} {errorId}>
  <select
    class="w-full min-w-0 rounded-lg border border-border-field bg-panel px-[0.65rem] py-[0.55rem] text-base text-ink disabled:cursor-not-allowed disabled:opacity-60"
    aria-label={label}
    aria-describedby={describedBy}
    aria-invalid={Boolean(fieldErrors[fieldKey])}
    data-testid={`tilt-bin-${fieldKey}`}
    {disabled}
    {value}
    onchange={handleChange}
  >
    {#each TILT_BIN_CHOICE_OPTIONS[fieldKey] as option (option.value)}
      <option value={option.value}>{translate(locale, option.labelKey)}</option>
    {/each}
  </select>
  <span id={hintId} class="text-sm text-muted-foreground">
    {#if disabled && disabledHintKey}
      {translate(locale, disabledHintKey)}
    {:else}
      {translate(locale, descriptionKey)}
    {/if}
  </span>
</ParameterField>
