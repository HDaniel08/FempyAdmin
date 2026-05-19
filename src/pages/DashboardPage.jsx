// src/pages/DashboardPage.jsx

import { useCallback, useEffect, useState } from 'react';
import { getDashboardSummary } from '../api/dashboardApi';
import { getPositions } from '../api/positionsApi';
import MoodChart from '../components/dashboard/MoodChart';
import DashboardInsights from '../components/dashboard/DashboardInsights';
function getInsights(data) {
  const insights = [];

  if (!data) return insights;

  // completion rate
  if (data.dailyMood.todayCompletionRate < 50) {
    insights.push({
      type: 'warning',
      text: 'Alacsony a mai kitöltési arány.',
    });
  }

  if (data.dailyMood.todayCompletionRate > 80) {
    insights.push({
      type: 'success',
      text: 'Kiváló kitöltési arány ma.',
    });
  }

  // trend
  if (data.moodTrend?.length >= 2) {
    const first = data.moodTrend[0].value;
    const last = data.moodTrend[data.moodTrend.length - 1].value;

    if (last > first) {
      insights.push({
        type: 'success',
        text: 'A hangulat javuló trendet mutat.',
      });
    }

    if (last < first) {
      insights.push({
        type: 'warning',
        text: 'A hangulat romló trendet mutat.',
      });
    }
  }

  return insights;
}
export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const insights = getInsights(data);
  const [positions, setPositions] = useState([]);
  const [range, setRange] = useState(7);
  const [positionId, setPositionId] = useState('');

  const loadPositions = useCallback(async () => {
    try {
      const data = await getPositions();
      setPositions(data);
    } catch (err) {
      console.error(err);
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);

    try {
      const res = await getDashboardSummary({
        range,
        positionId: positionId || undefined,
      });

      setData(res);
    } catch (e) {
      console.error('Dashboard error:', e);
    } finally {
      setLoading(false);
    }
  }, [range, positionId]);

  useEffect(() => {
    loadPositions();
  }, [loadPositions]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return <DashboardSkeleton />;
  }

  if (!data) {
    return <div>Hiba a betöltés során</div>;
  }

 return (
  <section className="page-stack">
    {/* HEADER + FILTER */}
    <div className="dashboard-toolbar">
      <div>
        <h1>Áttekintés</h1>
        <p>Gyors áttekintés a szervezet aktuális állapotáról.</p>
      </div>

      <div className="dashboard-filters">
        <select value={range} onChange={(e) => setRange(Number(e.target.value))}>
          <option value={7}>Utolsó 7 nap</option>
          <option value={14}>Utolsó 14 nap</option>
          <option value={30}>Utolsó 30 nap</option>
        </select>

        <select value={positionId} onChange={(e) => setPositionId(e.target.value)}>
          <option value="">Minden pozíció</option>

          {positions.map((position) => (
            <option key={position.id} value={position.id}>
              {position.name}
            </option>
          ))}
        </select>
      </div>
    </div>

    <DashboardTodos data={data} />

    {/* INSIGHTS */}
    <section className="dashboard-section">
      <div className="section-title">
        <h2>Gyors insightok</h2>
        <p>Automatikus értelmezés a kiválasztott adatok alapján.</p>
      </div>

      <DashboardInsights data={data} insights={insights} />
    </section>

    {/* CARDS */}
    <section className="dashboard-section">
      <div className="section-title">
        <h2>Gyors áttekintés</h2>
        <p>Legfontosabb mutatók.</p>
      </div>

      <div className="dashboard-grid">
        <Card title="Aktív felhasználók" value={data.users.active} />
        

        <Card
          title="Mai mood kitöltések"
          value={data.dailyMood.todayAnswers}
        />

        <Card
          title="Kitöltési arány"
          value={`${data.dailyMood.todayCompletionRate}%`}
        />

        <Card
          title="Időszaki átlag mood"
          value={data.dailyMood.rangeAverage ?? '-'}
        />

        <Card
          title="Időszaki válaszok"
          value={data.dailyMood.rangeAnswers}
        />

        <Card
          title="Függő kérdőívek"
          value={data.dailyQuestions.pendingAnswers}
        />

        <Card
          title="Aktív kérdések"
          value={data.dailyQuestions.activeQuestions}
        />
      </div>
    </section>

    {/* CHART */}
    <section className="dashboard-section">
      <div className="section-title">
        <h2>Trendek</h2>
        <p>Hangulati adatok grafikonon.</p>
      </div>

      <MoodChart data={data.moodTrend || []} />
    </section>
  </section>
);
}

function Card({ title, value }) {
  return (
    <div className="dashboard-card">
      <span className="card-title">{title}</span>
      <strong className="card-value">{value}</strong>
    </div>
  );
}

function DashboardTodos({ data }) {
  const todos = [];
  if ((data.dailyQuestions?.pendingAnswers ?? 0) > 0) {
    todos.push({
      title: 'Függő kérdőívek',
      detail: `${data.dailyQuestions.pendingAnswers} válasz vár kitöltésre.`,
    });
  }
  if ((data.dailyMood?.todayCompletionRate ?? 0) < 60) {
    todos.push({
      title: 'Mai mood kitöltés',
      detail: `A mai arany ${data.dailyMood.todayCompletionRate}%.`,
    });
  }
  if ((data.users?.inactive ?? 0) > 0) {
    todos.push({
      title: 'Inaktív felhasználók',
      detail: `${data.users.inactive} inaktív user van a tenantban.`,
    });
  }

  if (!todos.length) return null;
  return (
    <section className="dashboard-section">
      <div className="section-title">
        <h2>Teendok</h2>
        <p>Akciok, amelyekkel gyorsan javithato a tenant allapota.</p>
      </div>
      <div className="todo-grid">
        {todos.map((todo) => (
          <div className="todo-card" key={todo.title}>
            <strong>{todo.title}</strong>
            <span>{todo.detail}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function DashboardSkeleton() {
  return (
    <section className="page-stack">
      <div className="skeleton-line wide" />
      <div className="dashboard-grid">
        {Array.from({ length: 6 }).map((_, index) => (
          <div className="skeleton-card" key={index} />
        ))}
      </div>
      <div className="skeleton-card tall" />
    </section>
  );
}
