import React from 'react';

// Visual playback indicator, not a measured frequency spectrum or audio filter.
// Works with provider streams without changing the audio element's CORS mode.
export default function PlaybackEqualizer({ playing, large = false }) {
  return <span className={'ns-equalizer' + (large ? ' ns-equalizer-large' : '')} data-playing={Boolean(playing)} aria-hidden="true">
    {Array.from({ length: 5 }, (_, index) => <i key={index} />)}
  </span>;
}
