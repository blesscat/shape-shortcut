<script lang="ts">
  import {
    displayParameterLabel,
    unitLabelFor,
  } from '../../../../features/cad/model-catalog'
  import ParameterControl from '../ParameterControl.svelte'
  import ParameterField from '../ParameterField.svelte'
  import type { ComponentPanelProps } from '../types'
  import {
    tiltBinFieldFor,
    tiltBinRawValueFor,
    type TiltBinNumericKey,
  } from './tilt-bin-parameters'

  let {
    locale,
    rawParameters,
    fieldErrors,
    onInputChange,
    fieldKey,
  }: ComponentPanelProps & { fieldKey: TiltBinNumericKey } = $props()

  let field = $derived(tiltBinFieldFor(fieldKey))
  let value = $derived(tiltBinRawValueFor(rawParameters, fieldKey))
</script>

<ParameterField
  {locale}
  label={displayParameterLabel(field, locale)}
  unit={unitLabelFor(locale, field.unit)}
  changed={value !== String(field.defaultValue)}
  error={fieldErrors[field.key]}
  errorId={`${field.key}-error`}
  onRestore={() => onInputChange(field.key, String(field.defaultValue))}
>
  <ParameterControl
    {locale}
    {field}
    {value}
    error={fieldErrors[field.key]}
    onChange={(nextValue) => onInputChange(field.key, nextValue)}
  />
</ParameterField>
