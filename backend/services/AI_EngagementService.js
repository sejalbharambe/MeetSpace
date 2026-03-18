const AI_EngagementScores = require('../models/AI_EngagementScores');
const Meeting = require('../models/Meeting');

class AI_EngagementService {
  
  // Formula: (speakingTime × 0.5) + (chatCount × 0.3) + (reactionCount × 0.2)
  calculateEngagementScore(speakingTime, chatCount, reactionCount, questionsAsked = 0, responsesGiven = 0) {
    const baseScore = (speakingTime * 0.5) + (chatCount * 0.3) + (reactionCount * 0.2);
    const bonusScore = (questionsAsked * 0.15) + (responsesGiven * 0.1);
    return Math.round((baseScore + bonusScore) * 100) / 100;
  }

  async updateUserEngagement(meetingId, userId, userName, metrics) {
    try {
      const { speakingTime, chatCount, reactionCount, questionsAsked, responsesGiven, screenShareTime } = metrics;
      
      const engagementScore = this.calculateEngagementScore(
        speakingTime || 0,
        chatCount || 0,
        reactionCount || 0,
        questionsAsked || 0,
        responsesGiven || 0
      );

      const scoreDoc = await AI_EngagementScores.findOneAndUpdate(
        { meetingId, userId },
        {
          meetingId,
          userId,
          userName,
          speakingTime: speakingTime || 0,
          chatCount: chatCount || 0,
          reactionCount: reactionCount || 0,
          questionsAsked: questionsAsked || 0,
          responsesGiven: responsesGiven || 0,
          screenShareTime: screenShareTime || 0,
          engagementScore,
          calculatedAt: new Date()
        },
        { upsert: true, new: true }
      );

      return scoreDoc;
    } catch (error) {
      console.error('Engagement update error:', error);
      throw error;
    }
  }

  async incrementMetric(meetingId, userId, metric, amount = 1) {
    const update = {};
    update[metric] = amount;
    
    const scoreDoc = await AI_EngagementScores.findOneAndUpdate(
      { meetingId, userId },
      { $inc: update },
      { new: true }
    );

    if (scoreDoc) {
      scoreDoc.engagementScore = this.calculateEngagementScore(
        scoreDoc.speakingTime,
        scoreDoc.chatCount,
        scoreDoc.reactionCount,
        scoreDoc.questionsAsked,
        scoreDoc.responsesGiven
      );
      await scoreDoc.save();
    }

    return scoreDoc;
  }

  async getLeaderboard(meetingId) {
    const scores = await AI_EngagementScores.find({ meetingId })
      .sort({ engagementScore: -1 })
      .limit(50);

    // Calculate percentiles
    const maxScore = scores.length > 0 ? scores[0].engagementScore : 1;
    
    return scores.map((score, index) => ({
      rank: index + 1,
      userId: score.userId,
      userName: score.userName,
      engagementScore: score.engagementScore,
      percentile: Math.round((score.engagementScore / maxScore) * 100),
      badges: score.badges,
      primaryBadge: score.primaryBadge,
      speakingTime: score.speakingTime,
      chatCount: score.chatCount,
      reactionCount: score.reactionCount
    }));
  }

  async finalizeMeetingEngagement(meetingId) {
    try {
      // Get all scores for this meeting
      const scores = await AI_EngagementScores.find({ meetingId }).sort({ engagementScore: -1 });
      
      if (scores.length === 0) return [];

      // Calculate max score for percentile
      const maxScore = scores[0].engagementScore || 1;

      // Assign ranks and percentiles
      for (let i = 0; i < scores.length; i++) {
        scores[i].rank = i + 1;
        scores[i].percentile = Math.round((scores[i].engagementScore / maxScore) * 100);
      }

      // Assign badges
      // Most Active - highest overall score
      if (scores[0]) {
        scores[0].badges.push({
          type: 'most-active',
          name: 'Most Active',
          icon: '🏆'
        });
        scores[0].primaryBadge = 'most-active';
      }

      // Top Speaker - highest speaking time
      const topSpeaker = [...scores].sort((a, b) => b.speakingTime - a.speakingTime)[0];
      if (topSpeaker && topSpeaker._id.toString() !== scores[0]?._id.toString()) {
        topSpeaker.badges.push({
          type: 'top-speaker',
          name: 'Top Speaker',
          icon: '🎤'
        });
        if (topSpeaker.primaryBadge === 'none') {
          topSpeaker.primaryBadge = 'top-speaker';
        }
      }

      // Chat Champion - most messages
      const chatChamp = [...scores].sort((a, b) => b.chatCount - a.chatCount)[0];
      if (chatChamp && chatChamp.chatCount > 3) {
        const alreadyHasBadge = chatChamp.badges.some(b => b.type === 'most-active' || b.type === 'top-speaker');
        if (!alreadyHasBadge) {
          chatChamp.badges.push({
            type: 'chat-champion',
            name: 'Chat Champion',
            icon: '💬'
          });
          if (chatChamp.primaryBadge === 'none') {
            chatChamp.primaryBadge = 'chat-champion';
          }
        }
      }

      // Fast Responder - most responses
      const fastResponder = [...scores].sort((a, b) => b.responsesGiven - a.responsesGiven)[0];
      if (fastResponder && fastResponder.responsesGiven > 2) {
        const hasBadge = fastResponder.badges.length > 0;
        if (!hasBadge) {
          fastResponder.badges.push({
            type: 'fast-responder',
            name: 'Fast Responder',
            icon: '⚡'
          });
          if (fastResponder.primaryBadge === 'none') {
            fastResponder.primaryBadge = 'fast-responder';
          }
        }
      }

      // Generate insights for each participant
      for (const score of scores) {
        score.insights = this.generateInsights(score, scores);
        await score.save();
      }

      return scores;
    } catch (error) {
      console.error('Finalize engagement error:', error);
      throw error;
    }
  }

  generateInsights(userScore, allScores) {
    const insights = {
      strengths: [],
      improvements: [],
      participationTrend: 'stable'
    };

    const avgSpeaking = allScores.reduce((sum, s) => sum + s.speakingTime, 0) / allScores.length;
    const avgChat = allScores.reduce((sum, s) => sum + s.chatCount, 0) / allScores.length;
    const avgReactions = allScores.reduce((sum, s) => sum + s.reactionCount, 0) / allScores.length;

    // Strengths
    if (userScore.speakingTime > avgSpeaking * 1.2) {
      insights.strengths.push('Active verbal contributor');
    }
    if (userScore.chatCount > avgChat * 1.2) {
      insights.strengths.push('Engaged in text discussions');
    }
    if (userScore.reactionCount > avgReactions * 1.2) {
      insights.strengths.push('Responsive to others');
    }
    if (userScore.rank === 1) {
      insights.strengths.push('Top performer in this meeting');
    }

    // Improvements
    if (userScore.speakingTime < avgSpeaking * 0.5) {
      insights.improvements.push('Consider contributing more verbally');
    }
    if (userScore.chatCount < avgChat * 0.5) {
      insights.improvements.push('Engage more in chat discussions');
    }
    if (userScore.reactionCount === 0) {
      insights.improvements.push('Use reactions to show engagement');
    }

    return insights;
  }

  async getUserMeetingHistory(userId) {
    const scores = await AI_EngagementScores.find({ userId })
      .sort({ calculatedAt: -1 })
      .limit(20)
      .populate('meetingId', 'title startTime');

    return scores.map(s => ({
      meetingId: s.meetingId?._id,
      meetingTitle: s.meetingId?.title || 'Unknown',
      date: s.calculatedAt,
      rank: s.rank,
      engagementScore: s.engagementScore,
      badges: s.badges,
      insights: s.insights
    }));
  }
}

module.exports = new AI_EngagementService();
