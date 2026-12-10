import { sceneScript } from './scene-script';

// Server component: renders the inline head script that sets the scene
// attributes on <html> before first paint. Put it first inside <body>.
export default function SceneScript({ ownsTheme = false }: { ownsTheme?: boolean }) {
  return <script dangerouslySetInnerHTML={{ __html: sceneScript({ ownsTheme }) }} />;
}
