<script module lang="ts">
  import { toDisplayName } from '$lib/entities/ref/displayName'
  import { defineMeta } from '@storybook/addon-svelte-csf'
  import { fn } from 'storybook/test'
  import WriteOutcomes from './WriteOutcomes.svelte'

  const notFound = JSON.stringify({ message: 'routes_notFound' })
  const failed = JSON.stringify({ message: 'error_server_title' })
  const taken = JSON.stringify({ message: 'areas_nameExists', params: { name: 'Neu' } })

  const { Story } = defineMeta({
    args: { ondiscard: fn(), ondismiss: fn(), refusals: [] },
    component: WriteOutcomes,
    parameters: { layout: 'fullscreen' },
    tags: ['autodocs'],
    title: 'Components/WriteOutcomes',
  })
</script>

<!-- The route went while the climber was offline: nothing to reopen, only dismiss. -->
<Story name="Route gone" args={{ refusals: [{ args: '{}', id: 'w1', message: notFound, name: 'ascents.create' }] }} />

<!-- The server failed on it three times: its route is still here, so the form reopens with the values. -->
<Story
  name="Can reopen"
  args={{
    refusals: [{ args: '{}', href: '/routes/5/ascents/add', id: 'w2', message: failed, name: 'ascents.create' }],
  }}
/>

<!-- Two at once stack in the order they were refused. -->
<Story
  name="Two"
  args={{
    refusals: [
      { args: '{}', id: 'w1', message: notFound, name: 'ascents.create' },
      { args: '{}', href: '/routes/5/ascents/add', id: 'w2', message: failed, name: 'ascents.create' },
    ],
  }}
/>

<!-- A sector made offline was refused: its three blocks wait with it until it is saved again or discarded. -->
<Story
  name="Refused sector with its blocks"
  args={{
    refusals: [
      {
        args: '{}',
        dependents: 3,
        href: '/areas/add?parent=2',
        id: 'w3',
        message: taken,
        name: 'areas.create',
        subject: { kind: 'sector', name: toDisplayName('Neu'), page: 'areas:-4', what: 'create' },
        text: 'Neu\n\nUfo\n\nKarma\n\nPlatte',
      },
    ],
  }}
/>
