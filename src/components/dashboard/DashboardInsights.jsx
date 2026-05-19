// src/components/dashboard/DashboardInsights.jsx

export default function DashboardInsights({ data }) {
  const insights = getInsights(data);

  if (!insights.length) return null;

  return (
    <div className="insight-grid">
      {insights.map((insight, index) => (
        <div key={index} className={`insight-card ${insight.type}`}>
          {insight.text}
        </div>
      ))}
    </div>
  );
}

function getInsights(data) {
  const insights = [];

  if (!data) return insights;

  const completion = data.dailyMood?.todayCompletionRate ?? 0;
  const trend = data.moodTrend ?? [];

  if (completion < 50) {
    insights.push({
      type: 'warning',
      text: 'A mai kitöltési arány alacsony, érdemes lehet emlékeztetni a kollegákat.',
    });
  }

  if ((data.dailyQuestions?.pendingAnswers ?? 0) > 10) {
    insights.push({
      type: 'warning',
      text: 'Magas a függőben lévő kérdőívek száma, érdemes utánanézni a kitöltéseknek.',
    });
  }

  if ((data.users?.inactive ?? 0) > 0) {
    insights.push({
      type: 'warning',
      text: 'Van inaktiv felhasznalo a tenantban, ellenorizd, hogy szandekos-e.',
    });
  }

  if (completion >= 80) {
    insights.push({
      type: 'success',
      text: 'A mai kitöltési arány erős, az adatok jól értelmezhetők.',
    });
  }

  if (trend.length >= 2) {
    const first = trend[0].value;
    const last = trend[trend.length - 1].value;

    if (last > first) {
      insights.push({
        type: 'success',
        text: 'A hangulati trend javulást mutat a kiválasztott időszakban.',
      });
    }

    if (last < first) {
      insights.push({
        type: 'warning',
        text: 'A hangulati trend csökkenést mutat a kiválasztott időszakban.',
      });
    }
  }

  return insights;
}
