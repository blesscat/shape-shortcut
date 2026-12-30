<script lang="ts">
  import { formatValidationIssue } from '../../../../i18n/diagnostics'
  import { translate } from '../../../../i18n'
  import OpenConnectSettings from '../OpenConnectSettings.svelte'
  import ParameterField from '../ParameterField.svelte'
  import type { ComponentPanelProps } from '../types'
  import HolderNumericField from './HolderNumericField.svelte'
  import {
    HOLDER_BODY_FIELD_KEYS,
    HOLDER_BOTTOM_TAPER_MODE_OPTIONS,
    HOLDER_FRONT_OPENING_FIELD_KEYS,
    HOLDER_SHAPE_OPTIONS,
    HOLDER_WIDTH_MODE_OPTIONS,
    holderBottomTaperEnabledForRawParameters,
    holderBottomTaperFieldKeysForRawParameters,
    holderBottomTaperModeForRawParameters,
    holderBottomTaperSeedForRawParameters,
    holderFrontOpeningEnabledForRawParameters,
    holderLayoutForRawParameters,
    holderShapeFieldKeysForRawParameters,
    holderShapeForRawParameters,
    holderWidthModeForRawParameters,
  } from './holder-parameters'

  let {
    locale,
    rawParameters,
    fieldErrors,
    onInputChange,
  }: ComponentPanelProps = $props()

  let layout = $derived(holderLayoutForRawParameters(rawParameters))
  let widthMode = $derived(holderWidthModeForRawParameters(rawParameters))
  let frontOpeningEnabled = $derived(
    holderFrontOpeningEnabledForRawParameters(rawParameters),
  )
  let bottomTaperEnabled = $derived(
    holderBottomTaperEnabledForRawParameters(rawParameters),
  )
  let bottomTaperMode = $derived(
    holderBottomTaperModeForRawParameters(rawParameters),
  )
  let bottomTaperModeDescriptionKey = $derived(
    HOLDER_BOTTOM_TAPER_MODE_OPTIONS.find(
      (option) => option.value === bottomTaperMode,
    )?.descriptionKey ?? HOLDER_BOTTOM_TAPER_MODE_OPTIONS[0]!.descriptionKey,
  )
  let widthModeDescriptionKey = $derived(
    HOLDER_WIDTH_MODE_OPTIONS.find((option) => option.value === widthMode)
      ?.descriptionKey ?? HOLDER_WIDTH_MODE_OPTIONS[0]!.descriptionKey,
  )

  function handleShapeChange(event: Event): void {
    if (!(event.currentTarget instanceof HTMLSelectElement)) return
    onInputChange('compartmentShape', event.currentTarget.value)
  }

  function handleFrontOpeningChange(event: Event): void {
    if (!(event.currentTarget instanceof HTMLInputElement)) return
    onInputChange('frontOpeningEnabled', String(event.currentTarget.checked))
  }

  // The bottom sizes are seeded before the taper turns on, so the enabled
  // taper never starts from a bottom that does not fit the top.
  function handleBottomTaperChange(event: Event): void {
    if (!(event.currentTarget instanceof HTMLInputElement)) return
    const enabled = event.currentTarget.checked
    if (enabled) {
      for (const [key, value] of holderBottomTaperSeedForRawParameters(
        rawParameters,
      )) {
        onInputChange(key, value)
      }
    }
    onInputChange('bottomTaperEnabled', String(enabled))
  }

  function handleBottomTaperModeChange(event: Event): void {
    if (!(event.currentTarget instanceof HTMLInputElement)) return
    if (!event.currentTarget.checked) return
    onInputChange('bottomTaperMode', event.currentTarget.value)
  }

  function handleWidthModeChange(event: Event): void {
    if (!(event.currentTarget instanceof HTMLInputElement)) return
    if (!event.currentTarget.checked) return
    onInputChange('widthMode', event.currentTarget.value)
  }
</script>

<fieldset class="m-0 grid gap-3 border-0 p-0">
  <p
    class="m-0 text-sm leading-6 text-muted-foreground"
    data-testid="opengrid-openconnect-holder-help"
  >
    {translate(locale, 'panel.openConnectHolder.description')}
  </p>

  <div class="grid gap-3" data-testid="opengrid-openconnect-holder-counts">
    {#each ['columnCount', 'rowCount'] as const as fieldKey (fieldKey)}
      <HolderNumericField
        {locale}
        {rawParameters}
        {fieldErrors}
        {onInputChange}
        {fieldKey}
      />
    {/each}
  </div>

  <ParameterField
    {locale}
    label={translate(locale, 'parameter.holderCompartmentShape')}
    error={fieldErrors.compartmentShape}
    errorId="compartmentShape-error"
  >
    <select
      aria-describedby={fieldErrors.compartmentShape
        ? 'compartmentShape-error'
        : undefined}
      aria-invalid={Boolean(fieldErrors.compartmentShape)}
      aria-label={translate(locale, 'parameter.holderCompartmentShape')}
      class="w-full rounded-lg border border-border-field bg-panel px-[0.65rem] py-[0.55rem] text-base text-ink"
      value={holderShapeForRawParameters(rawParameters)}
      onchange={handleShapeChange}
    >
      {#each HOLDER_SHAPE_OPTIONS as option (option.value)}
        <option value={option.value}>
          {translate(locale, option.labelKey)}
        </option>
      {/each}
    </select>
  </ParameterField>

  <div
    class="grid gap-3"
    data-testid="opengrid-openconnect-holder-shape-dimensions"
  >
    {#each holderShapeFieldKeysForRawParameters(rawParameters) as fieldKey (fieldKey)}
      <HolderNumericField
        {locale}
        {rawParameters}
        {fieldErrors}
        {onInputChange}
        {fieldKey}
      />
    {/each}
  </div>

  <p class="m-0 text-sm leading-6 text-muted-foreground">
    {translate(locale, 'parameter.holderThicknessHelp')}
  </p>
  {#each HOLDER_BODY_FIELD_KEYS as fieldKey (fieldKey)}
    <HolderNumericField
      {locale}
      {rawParameters}
      {fieldErrors}
      {onInputChange}
      {fieldKey}
    />
  {/each}

  <fieldset
    class="grid gap-2 border-0 p-0"
    aria-describedby={fieldErrors.widthMode ? 'widthMode-error' : undefined}
    aria-invalid={Boolean(fieldErrors.widthMode)}
    aria-label={translate(locale, 'panel.openConnectHolder.widthMode')}
    role="radiogroup"
    data-testid="opengrid-openconnect-holder-width-mode"
  >
    <legend class="font-[650]">
      {translate(locale, 'panel.openConnectHolder.widthMode')}
    </legend>
    <div class="flex flex-wrap gap-x-4 gap-y-2">
      {#each HOLDER_WIDTH_MODE_OPTIONS as option (option.value)}
        <label class="flex min-w-0 items-start gap-2">
          <input
            aria-label={translate(locale, option.labelKey)}
            class="mt-1 accent-primary"
            name="opengrid-openconnect-holder-width-mode"
            type="radio"
            value={option.value}
            checked={widthMode === option.value}
            onchange={handleWidthModeChange}
          />
          <span class="font-[650]">{translate(locale, option.labelKey)}</span>
        </label>
      {/each}
    </div>
    <span class="text-sm text-muted-foreground">
      {translate(locale, widthModeDescriptionKey)}
    </span>
    {#if fieldErrors.widthMode}
      <span id="widthMode-error" class="text-sm text-error" role="alert">
        {formatValidationIssue(locale, fieldErrors.widthMode)}
      </span>
    {/if}
  </fieldset>

  <p class="m-0 text-sm leading-6 text-muted-foreground">
    {translate(locale, 'parameter.holderForwardTiltHelp')}
  </p>
  <HolderNumericField
    {locale}
    {rawParameters}
    {fieldErrors}
    {onInputChange}
    fieldKey="tiltAngle"
  />

  <fieldset
    class="grid gap-3 rounded-lg border border-border-field p-3"
    data-testid="opengrid-openconnect-holder-front-opening"
  >
    <label class="flex items-center gap-2">
      <input
        class="accent-primary"
        type="checkbox"
        aria-describedby={fieldErrors.frontOpeningEnabled
          ? 'frontOpeningEnabled-error'
          : undefined}
        aria-invalid={Boolean(fieldErrors.frontOpeningEnabled)}
        aria-label={translate(locale, 'parameter.holderFrontOpeningEnabled')}
        checked={frontOpeningEnabled}
        onchange={handleFrontOpeningChange}
      />
      <span class="font-[650]">
        {translate(locale, 'parameter.holderFrontOpeningEnabled')}
      </span>
    </label>
    {#if fieldErrors.frontOpeningEnabled}
      <span
        id="frontOpeningEnabled-error"
        class="text-sm text-error"
        role="alert"
      >
        {formatValidationIssue(locale, fieldErrors.frontOpeningEnabled)}
      </span>
    {/if}
    {#if frontOpeningEnabled}
      <p class="m-0 text-sm leading-6 text-muted-foreground">
        {translate(locale, 'parameter.holderFrontOpeningHelp')}
      </p>
      {#each HOLDER_FRONT_OPENING_FIELD_KEYS as fieldKey (fieldKey)}
        <HolderNumericField
          {locale}
          {rawParameters}
          {fieldErrors}
          {onInputChange}
          {fieldKey}
        />
      {/each}
    {/if}
  </fieldset>

  <fieldset
    class="grid gap-3 rounded-lg border border-border-field p-3"
    data-testid="opengrid-openconnect-holder-bottom-taper"
  >
    <label class="flex items-center gap-2">
      <input
        class="accent-primary"
        type="checkbox"
        aria-describedby={fieldErrors.bottomTaperEnabled
          ? 'bottomTaperEnabled-error'
          : undefined}
        aria-invalid={Boolean(fieldErrors.bottomTaperEnabled)}
        aria-label={translate(locale, 'parameter.holderBottomTaperEnabled')}
        checked={bottomTaperEnabled}
        onchange={handleBottomTaperChange}
      />
      <span class="font-[650]">
        {translate(locale, 'parameter.holderBottomTaperEnabled')}
      </span>
    </label>
    {#if fieldErrors.bottomTaperEnabled}
      <span
        id="bottomTaperEnabled-error"
        class="text-sm text-error"
        role="alert"
      >
        {formatValidationIssue(locale, fieldErrors.bottomTaperEnabled)}
      </span>
    {/if}
    {#if bottomTaperEnabled}
      <p class="m-0 text-sm leading-6 text-muted-foreground">
        {translate(locale, 'parameter.holderBottomTaperHelp')}
      </p>
      <fieldset
        class="grid gap-2 border-0 p-0"
        aria-describedby={fieldErrors.bottomTaperMode
          ? 'bottomTaperMode-error'
          : undefined}
        aria-invalid={Boolean(fieldErrors.bottomTaperMode)}
        aria-label={translate(
          locale,
          'panel.openConnectHolder.bottomTaperMode',
        )}
        role="radiogroup"
        data-testid="opengrid-openconnect-holder-bottom-taper-mode"
      >
        <legend class="font-[650]">
          {translate(locale, 'panel.openConnectHolder.bottomTaperMode')}
        </legend>
        <div class="flex flex-wrap gap-x-4 gap-y-2">
          {#each HOLDER_BOTTOM_TAPER_MODE_OPTIONS as option (option.value)}
            <label class="flex min-w-0 items-start gap-2">
              <input
                aria-label={translate(locale, option.labelKey)}
                class="mt-1 accent-primary"
                name="opengrid-openconnect-holder-bottom-taper-mode"
                type="radio"
                value={option.value}
                checked={bottomTaperMode === option.value}
                onchange={handleBottomTaperModeChange}
              />
              <span class="font-[650]">
                {translate(locale, option.labelKey)}
              </span>
            </label>
          {/each}
        </div>
        <span class="text-sm text-muted-foreground">
          {translate(locale, bottomTaperModeDescriptionKey)}
        </span>
        {#if fieldErrors.bottomTaperMode}
          <span
            id="bottomTaperMode-error"
            class="text-sm text-error"
            role="alert"
          >
            {formatValidationIssue(locale, fieldErrors.bottomTaperMode)}
          </span>
        {/if}
      </fieldset>
      {#each holderBottomTaperFieldKeysForRawParameters(rawParameters) as fieldKey (fieldKey)}
        <HolderNumericField
          {locale}
          {rawParameters}
          {fieldErrors}
          {onInputChange}
          {fieldKey}
        />
      {/each}
    {/if}
  </fieldset>

  <OpenConnectSettings {locale} {rawParameters} {fieldErrors} {onInputChange}>
    <div
      class="rounded-lg border border-border-field bg-panel-muted px-3 py-2 text-sm"
      data-testid="opengrid-openconnect-holder-interface-summary"
    >
      <span class="font-[650]">
        {translate(locale, 'panel.openConnectOrganizer.interfaceSummary')}
      </span>
      {#if layout}
        <span class="ml-2">
          {translate(locale, 'panel.openConnectOrganizer.interfaceValue', {
            columns: layout.connectorColumns,
            rows: layout.connectorRows,
            width: layout.rearInterfaceWidth.toFixed(2),
            height: layout.rearInterfaceHeight.toFixed(2),
          })}
        </span>
      {:else}
        <span class="ml-2 text-muted-foreground">
          {translate(locale, 'panel.openConnectOrganizer.interfaceInvalid')}
        </span>
      {/if}
    </div>
  </OpenConnectSettings>

  <p
    class="m-0 text-sm leading-6 text-muted-foreground"
    data-testid="opengrid-openconnect-holder-print-orientation"
  >
    {translate(locale, 'panel.openConnectHolder.printOrientation')}
  </p>
</fieldset>
