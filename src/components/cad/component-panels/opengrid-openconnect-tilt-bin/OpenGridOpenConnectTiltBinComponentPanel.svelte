<script lang="ts">
  import { translate } from '../../../../i18n'
  import type { ComponentPanelProps } from '../types'
  import TiltBinChoiceField from './TiltBinChoiceField.svelte'
  import TiltBinNumericField from './TiltBinNumericField.svelte'
  import {
    TILT_BIN_FIT_FIELD_KEYS,
    TILT_BIN_SIZE_FIELD_KEYS,
    tiltBinKeepOutReadoutFor,
    tiltBinLiteTopReadoutFor,
    tiltBinPoseControlDisabledFor,
    tiltBinSlotRotationDegreesFor,
  } from './tilt-bin-parameters'

  let {
    locale,
    rawParameters,
    fieldErrors,
    onInputChange,
  }: ComponentPanelProps = $props()

  const t = (key: string, values?: Record<string, string | number>) =>
    translate(locale, key, values)

  let keepOut = $derived(tiltBinKeepOutReadoutFor(rawParameters))
  let liteTop = $derived(tiltBinLiteTopReadoutFor(rawParameters))
  let poseDisabled = $derived(tiltBinPoseControlDisabledFor(rawParameters))
  let slotRotation = $derived(tiltBinSlotRotationDegreesFor(rawParameters))
</script>

<fieldset class="m-0 grid gap-3 border-0 p-0">
  <p
    class="m-0 text-sm leading-6 text-muted-foreground"
    data-testid="tilt-bin-help"
  >
    {t('panel.tiltBin.description')}
  </p>

  <TiltBinChoiceField
    {locale}
    {rawParameters}
    {fieldErrors}
    {onInputChange}
    fieldKey="part"
    labelKey="parameter.tiltBinPart"
  />
  <TiltBinChoiceField
    {locale}
    {rawParameters}
    {fieldErrors}
    {onInputChange}
    fieldKey="assemblyPose"
    labelKey="parameter.tiltBinAssemblyPose"
    disabled={poseDisabled}
    disabledHintKey="panel.tiltBin.pose.assemblyOnly"
  />

  <div class="grid gap-3" data-testid="tilt-bin-size">
    {#each TILT_BIN_SIZE_FIELD_KEYS as fieldKey (fieldKey)}
      <TiltBinNumericField
        {locale}
        {rawParameters}
        {fieldErrors}
        {onInputChange}
        {fieldKey}
      />
    {/each}
  </div>

  <TiltBinChoiceField
    {locale}
    {rawParameters}
    {fieldErrors}
    {onInputChange}
    fieldKey="topSurface"
    labelKey="parameter.tiltBinTopSurface"
  />
  {#if liteTop}
    <p
      class="m-0 text-sm text-muted-foreground"
      data-testid="tilt-bin-lite-top"
    >
      {t('panel.tiltBin.liteTopValue', {
        cells: liteTop.cells,
        frontStrip: liteTop.frontStrip,
      })}
    </p>
  {/if}

  <div class="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
    <TiltBinChoiceField
      {locale}
      {rawParameters}
      {fieldErrors}
      {onInputChange}
      fieldKey="openConnectDirection"
      labelKey="parameter.tiltBinOpenConnectDirection"
    />
    <svg
      class="mt-7 h-14 w-14 text-ink"
      viewBox="-16 -16 32 32"
      role="img"
      aria-label={t('panel.tiltBin.directionPreview')}
      data-testid="tilt-bin-direction-preview"
      data-rotation={slotRotation}
    >
      <rect
        x="-14"
        y="-14"
        width="28"
        height="28"
        rx="2"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
      />
      <g transform={`rotate(${slotRotation})`}>
        <path
          d="M0 -8 V7 M-5 2 L0 8 L5 2"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </g>
    </svg>
  </div>

  <div class="grid gap-3" data-testid="tilt-bin-fit">
    {#each TILT_BIN_FIT_FIELD_KEYS as fieldKey (fieldKey)}
      <TiltBinNumericField
        {locale}
        {rawParameters}
        {fieldErrors}
        {onInputChange}
        {fieldKey}
      />
    {/each}
  </div>

  <div
    class="grid gap-1 rounded-lg border border-border-field bg-panel-muted px-3 py-2 text-sm"
    data-testid="tilt-bin-keep-out"
    aria-live="polite"
  >
    <span class="font-[650]">{t('panel.tiltBin.keepOut')}</span>
    {#if keepOut}
      <span data-testid="tilt-bin-keep-out-value">
        {t('panel.tiltBin.keepOutValue', {
          drop: keepOut.drop,
          reach: keepOut.reach,
        })}
      </span>
      <span class="text-muted-foreground">
        {t('panel.tiltBin.keepOutNote')}
      </span>
    {:else}
      <span class="text-muted-foreground">
        {t('panel.tiltBin.keepOutInvalid')}
      </span>
    {/if}
  </div>

  <p
    class="m-0 rounded-lg border border-border-field px-3 py-2 text-sm leading-6"
    data-testid="tilt-bin-first-print"
  >
    <span class="font-[650]">{t('panel.tiltBin.firstPrintTitle')}</span>
    {t('panel.tiltBin.firstPrintBody')}
  </p>
</fieldset>
