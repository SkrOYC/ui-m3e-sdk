<script lang="ts">
  import { buttonDescription, iconButtonDescription } from "@ui-m3e-sdk/core/descriptions";
  import { Button } from "@ui-m3e-sdk/svelte/button";
  import { IconButton } from "@ui-m3e-sdk/svelte/icon-button";

  import { Tooltip, TooltipContent, TooltipTrigger } from "@ui-sdk/svelte/tooltip";

  import { bookmarkFilled, bookmarkOutline, expressiveButtonRows, expressiveIconRows, iconBookmark, namedTooltip, stretchedButton } from "./pilot-cases.js";

  let { broken = false, tooltip = false }: { broken?: boolean; tooltip?: boolean } = $props();

  const sizes = buttonDescription.options[1].values;
  const buttonVariants = buttonDescription.options[0].values;
  const iconVariants = iconButtonDescription.options[0].values;
  const toggleVariants = buttonVariants.filter((variant) => variant !== "text");

  let actions = $state(0);
  let iconActions = $state(0);
  let toggleSource = $state("");
  let boundButton = $state(false);
  let boundIcon = $state(false);
  let disabledClicks = $state(0);
  let disabledChanges = $state(0);
</script>

{#snippet glyph()}
  <svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor">
    <path d="M11 3h2v8h8v2h-8v8h-2v-8H3v-2h8z" />
  </svg>
{/snippet}

<section aria-label="Pilot controls">
  <Button id="primary-action" data-count={actions} onclick={() => { actions += 1; }}>
    Compose
  </Button>
  <Button id="primary-toggle" toggle onPressedChange={(_, details) => { toggleSource = details.source; }} data-source={toggleSource}>
    Keep draft
  </Button>
  <IconButton id="primary-icon" variant="filled" size="x-small" width="narrow" icon={glyph} aria-label="Add draft" data-count={iconActions} onclick={() => { iconActions += 1; }} />
  <span id="icon-label">Follow topic</span>
  <IconButton id="primary-icon-toggle" toggle icon={glyph} aria-labelledby="icon-label" />
  <Button id="icon-and-label" leadingIcon={glyph} trailingIcon={glyph}>Publish draft</Button>
  <Button id="disabled-action" disabled>Publishing unavailable</Button>
  <Button id="focusable-disabled-action" disabled focusableWhenDisabled>Retry unavailable</Button>
  <Button id="bound-button" toggle bind:pressed={boundButton} data-owner={boundButton}>Bound button</Button>
  <IconButton id="bound-icon" toggle bind:pressed={boundIcon} data-owner={boundIcon} icon={glyph} aria-label="Bound icon" />
  <Button id="controlled-button" toggle pressed={false}>Controlled button</Button>
  <IconButton id="controlled-icon" toggle pressed={false} icon={glyph} aria-label="Controlled icon" />
  <Button id="disabled-toggle" toggle disabled focusableWhenDisabled defaultPressed data-clicks={disabledClicks} data-changes={disabledChanges} onclick={() => { disabledClicks += 1; }} onPressedChange={() => { disabledChanges += 1; }}>Disabled toggle</Button>
  <IconButton id="disabled-icon-toggle" toggle disabled focusableWhenDisabled defaultPressed data-clicks={disabledClicks} data-changes={disabledChanges} onclick={() => { disabledClicks += 1; }} onPressedChange={() => { disabledChanges += 1; }} icon={glyph} aria-label="Disabled icon toggle" />
  <Button id="native-disabled-toggle" toggle disabled defaultPressed>Native disabled toggle</Button>
  <Button id="hidden-action" hidden>Hidden action</Button>
  <div data-agent-confirm="Pin the draft">
    <IconButton id="confirmed-icon" variant="tonal" toggle icon={glyph} aria-label="Pin draft" />
  </div>
  {#if broken}
    <IconButton id="unnamed-icon" icon={glyph} />
    <span id="empty-icon-label"><img alt="" /></span>
    <IconButton id="empty-labelled-icon" aria-labelledby="empty-icon-label" icon={glyph} />
    <Button variant="text" toggle>Text toggle request</Button>
    <form id="disabled-form">
      <input name="draft" value="original" />
      <Button id="disabled-submit" type="submit" disabled focusableWhenDisabled>Disabled submit</Button>
      <IconButton id="disabled-reset" type="reset" disabled focusableWhenDisabled icon={glyph} aria-label="Disabled reset" />
      <Button id="disabled-button-reset" type="reset" disabled focusableWhenDisabled>Disabled button reset</Button>
      <IconButton id="disabled-icon-submit" type="submit" disabled focusableWhenDisabled icon={glyph} aria-label="Disabled icon submit" />
      <Button id="valued-toggle" toggle value={42}>Valued toggle</Button>
      <IconButton id="valued-icon-toggle" toggle value="icon-value" icon={glyph} aria-label="Valued icon toggle" />
    </form>
  {/if}
</section>

<section aria-label="Button scales and variants">
  {#each sizes as size (size)}
    <div class="pilot-row">
      {#each buttonVariants as variant (variant)}
        <Button id="button-{variant}-{size}" {variant} {size}>{variant} {size}</Button>
      {/each}
    </div>
    <div class="pilot-row">
      {#each toggleVariants as variant (variant)}
        <Button id="toggle-{variant}-{size}-off" toggle {variant} {size}>{variant} {size} unselected</Button>
        <Button id="toggle-{variant}-{size}-on" toggle defaultPressed {variant} {size}>{variant} {size} selected</Button>
      {/each}
    </div>
    <div class="pilot-row">
      {#each iconVariants as variant (variant)}
        <IconButton id="icon-{variant}-{size}" {variant} {size} aria-label="{variant} {size} icon" icon={glyph} />
        <IconButton id="icon-toggle-{variant}-{size}" toggle defaultPressed {variant} {size} aria-label="{variant} {size} selected icon" icon={glyph} />
      {/each}
    </div>
  {/each}
</section>

{#snippet bookmark()}
  <svg data-pilot-glyph="off" viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor">
    <path d={bookmarkOutline} />
  </svg>
  <svg data-pilot-glyph="on" viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor">
    <path d={bookmarkFilled} />
  </svg>
{/snippet}

<section aria-label="Square Button and button content">
  {#each expressiveButtonRows as specimens (specimens[0]?.id)}
    <div class="pilot-row">
      {#each specimens as { id, label, shape, size, toggle, variant } (id)}
        <Button {id} {shape} {size} {toggle} {variant}>{label}</Button>
      {/each}
    </div>
  {/each}
  <div class="pilot-stretched">
    <Button id={stretchedButton.id} shape={stretchedButton.shape} toggle leadingIcon={bookmark}>
      {stretchedButton.label}
    </Button>
  </div>
</section>

<section aria-label="Square Icon Button widths and content">
  {#each expressiveIconRows as specimens (specimens[0]?.id)}
    <div class="pilot-row">
      {#each specimens as specimen (specimen.id)}
        <IconButton id={specimen.id} {...specimen.attributes} shape={specimen.shape} size={specimen.size} toggle={specimen.toggle} width={specimen.width} icon={glyph} />
      {/each}
    </div>
  {/each}
  <IconButton id={iconBookmark.id} {...iconBookmark.attributes} shape={iconBookmark.shape} toggle icon={bookmark} />
</section>

{#if tooltip}
  <section aria-label="Icon Button tooltip">
    <Tooltip type="description">
      <TooltipTrigger>
        {#snippet render({ props })}
          <IconButton {...props} aria-label={namedTooltip.label} icon={glyph} />
        {/snippet}
      </TooltipTrigger>
      <TooltipContent class="pilot-tooltip" side="bottom">{namedTooltip.text}</TooltipContent>
    </Tooltip>
  </section>
{/if}
