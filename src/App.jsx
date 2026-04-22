// App.jsx：アプリのルートコンポーネント
// appPhase に応じて表示するコンポーネントを切り替える
import { GameProvider, useGame } from './context/GameContext';
import { RecordingProvider } from './context/RecordingContext';
import GameSetup from './components/GameSetup/GameSetup';
import StatsRecorder from './components/StatsRecorder/StatsRecorder';
import OutputPanel from './components/Output/OutputPanel';
import GameHistory from './components/GameHistory/GameHistory';
import ManualPage from './components/Manual/ManualPage';
import './index.css';

// フェーズに応じたコンポーネントを返す内部コンポーネント
function AppContent() {
  const { appPhase } = useGame();

  switch (appPhase) {
    case 'recording':
      return (
        <RecordingProvider>
          <StatsRecorder />
        </RecordingProvider>
      );
    case 'editor':
      return <OutputPanel />;
    case 'history':
      return <GameHistory />;
    case 'manual':
      return <ManualPage />;
    default:
      return <GameSetup />;
  }
}

export default function App() {
  return (
    <GameProvider>
      <AppContent />
    </GameProvider>
  );
}
