export type Slide = {
  title: string;
  subtitle?: string;
  // Draws the slide. Slides with `live: true` run real commands; nav waits.
  render: () => Promise<void> | void;
  live?: boolean;
};
