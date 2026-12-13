export interface SampleArtwork {
  id: string;
  title: string;
  aspectLabel: string;
  filename: string;
  url: string;
}

export const SAMPLE_ARTWORKS: readonly SampleArtwork[] = [
  {
    id: 'arch-wide',
    title: 'Concrete',
    aspectLabel: '16:9 wide',
    filename: 'twilight_concrete.jpg',
    url: '/src/assets/images/sample_arch_wide_1797120757147.jpg',
  },
  {
    id: 'studio-poster',
    title: 'Terracotta',
    aspectLabel: '4:3 studio',
    filename: 'terracotta_vessels.jpg',
    url: '/src/assets/images/sample_studio_poster_1797120756796.jpg',
  },
  {
    id: 'botanical-portrait',
    title: 'Monstera',
    aspectLabel: '3:4 portrait',
    filename: 'monstera_study.jpg',
    url: '/src/assets/images/sample_botanical_portrait_1797120757185.jpg',
  },
] as const;
