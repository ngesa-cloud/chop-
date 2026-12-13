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
    url: `${import.meta.env.BASE_URL}src/assets/images/concrete-wide.jpg`,
  },
  {
    id: 'studio-poster',
    title: 'Terracotta',
    aspectLabel: '4:3 studio',
    filename: 'terracotta_vessels.jpg',
    url: `${import.meta.env.BASE_URL}src/assets/images/terracotta-studio.jpg`,
  },
  {
    id: 'botanical-portrait',
    title: 'Monstera',
    aspectLabel: '3:4 portrait',
    filename: 'monstera_study.jpg',
    url: `${import.meta.env.BASE_URL}src/assets/images/monstera-portrait.jpg`,
  },
] as const;
