import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VISUAL_VOTING_CARDS,
  DNA_DIM_ORDER,
  toggleMemberVote,
  removeMemberFromVotes,
  computeIndividualVector,
  analyzeGroupVoting,
  buildGroupMemberInputs,
  type VotingMember,
  type VisualVoteMap,
} from './visual-voting';

const FAMILY_4: VotingMember[] = [
  { id: 'john', name: 'John', ageGroup: 'adult', avatarId: 'gold' },
  { id: 'sarah', name: 'Sarah', ageGroup: 'adult', avatarId: 'nile' },
  { id: 'adam', name: 'Adam', ageGroup: 'child', avatarId: 'terracotta' },
  { id: 'emma', name: 'Emma', ageGroup: 'child', avatarId: 'oasis' },
];

test('VISUAL_VOTING_CARDS covers all 6 unique Visual DNA dimensions', () => {
  assert.equal(VISUAL_VOTING_CARDS.length, 6);
  const dims = new Set(VISUAL_VOTING_CARDS.map((c) => c.dimension));
  assert.equal(dims.size, 6);
  for (const dim of DNA_DIM_ORDER) {
    assert.ok(dims.has(dim), `Missing dimension ${dim}`);
  }
});

test('toggleMemberVote adds and deselects votes cleanly without mutating previous map', () => {
  let votes: VisualVoteMap = {};
  votes = toggleMemberVote(votes, 'vote-khufu-boat', 'john');
  assert.deepEqual(votes['vote-khufu-boat'], ['john']);

  votes = toggleMemberVote(votes, 'vote-khufu-boat', 'adam');
  assert.deepEqual(votes['vote-khufu-boat'], ['john', 'adam']);

  // Deselect john
  const afterDeselect = toggleMemberVote(votes, 'vote-khufu-boat', 'john');
  assert.deepEqual(afterDeselect['vote-khufu-boat'], ['adam']);
  // Original map unchanged
  assert.deepEqual(votes['vote-khufu-boat'], ['john', 'adam']);
});

test('individual Visual DNA profiles remain distinct (not averaged) for conflicting interests', () => {
  const votes: VisualVoteMap = {
    'vote-khufu-boat': ['john', 'adam'],
    'vote-tutankhamun-gold': ['sarah', 'emma'],
    'vote-senet-mystery': ['adam', 'emma'],
    'vote-ramses-colossus': ['john', 'sarah', 'adam', 'emma'],
  };

  const analysis = analyzeGroupVoting(FAMILY_4, votes);
  assert.equal(analysis.profiles.length, 4);

  const john = analysis.profiles.find((p) => p.memberId === 'john')!;
  const sarah = analysis.profiles.find((p) => p.memberId === 'sarah')!;
  const adam = analysis.profiles.find((p) => p.memberId === 'adam')!;

  // John voted engineering + monumentality; Sarah voted artisticDetail + monumentality
  assert.ok(john.vector.engineeringInnovation > sarah.vector.engineeringInnovation);
  assert.ok(sarah.vector.artisticDetail > john.vector.artisticDetail);
  // Adam voted mystery while John did not
  assert.ok(adam.vector.mystery > john.vector.mystery);

  // Shared & unanimous cards detected accurately
  assert.ok(analysis.sharedCardIds.includes('vote-khufu-boat'));
  assert.ok(analysis.sharedCardIds.includes('vote-tutankhamun-gold'));
  assert.ok(analysis.sharedCardIds.includes('vote-senet-mystery'));
  assert.deepEqual(analysis.allVotedCardIds, ['vote-ramses-colossus']);
});

test('member with zero votes is treated as open to discovery with a valid balanced vector', () => {
  const votes: VisualVoteMap = {
    'vote-khufu-boat': ['john'],
    'vote-senet-mystery': ['adam'],
  };

  const sarahRes = computeIndividualVector('sarah', votes);
  assert.equal(sarahRes.openToDiscovery, true);
  assert.deepEqual(sarahRes.votedCardIds, []);
  for (const dim of DNA_DIM_ORDER) {
    assert.equal(sarahRes.vector[dim], 0.55);
  }

  const inputs = buildGroupMemberInputs(FAMILY_4, votes, false);
  const sarahInput = inputs.find((m) => m.name === 'Sarah')!;
  assert.equal(sarahInput.title, 'Open Explorer');
  assert.equal(sarahInput.ageGroup, 'adult');
});

test('skipped cards do not penalize or count votes even if previously voted', () => {
  const votes: VisualVoteMap = {
    'vote-khufu-boat': ['john'],
    'vote-daily-life': ['john'],
  };

  const withoutSkip = computeIndividualVector('john', votes, []);
  const withSkip = computeIndividualVector('john', votes, ['vote-daily-life']);

  assert.equal(withoutSkip.votedCardIds.length, 2);
  assert.deepEqual(withSkip.votedCardIds, ['vote-khufu-boat']);
  assert.ok(withSkip.vector.humanStories < withoutSkip.vector.humanStories);
});

test('handles varying group sizes (2 and 6 members) and member removal cleanly', () => {
  const pair: VotingMember[] = [
    { id: 'a', name: 'Nour', ageGroup: 'adult', avatarId: 'gold' },
    { id: 'b', name: 'Youssef', ageGroup: 'adult', avatarId: 'nile' },
  ];
  const pairVotes: VisualVoteMap = {
    'vote-daily-life': ['a'],
    'vote-royal-regalia': ['b'],
  };
  const pairAnalysis = analyzeGroupVoting(pair, pairVotes);
  assert.equal(pairAnalysis.sharedCardIds.length, 0);
  assert.deepEqual(pairAnalysis.uniqueCardIdsByMember['a'], ['vote-daily-life']);
  assert.deepEqual(pairAnalysis.uniqueCardIdsByMember['b'], ['vote-royal-regalia']);

  const sixMembers: VotingMember[] = Array.from({ length: 6 }, (_, i) => ({
    id: `m${i}`,
    name: `Member ${i + 1}`,
    ageGroup: i >= 4 ? 'child' : 'adult',
    avatarId: 'gold',
  }));
  const sixVotes: VisualVoteMap = { 'vote-ramses-colossus': sixMembers.map((m) => m.id) };
  const sixAnalysis = analyzeGroupVoting(sixMembers, sixVotes);
  assert.equal(sixAnalysis.profiles.length, 6);
  assert.deepEqual(sixAnalysis.allVotedCardIds, ['vote-ramses-colossus']);

  const cleaned = removeMemberFromVotes(sixVotes, 'm5');
  assert.equal(cleaned['vote-ramses-colossus'].length, 5);
});

test('buildGroupMemberInputs outputs Arabic titles and preserves child ageGroup', () => {
  const votes: VisualVoteMap = {
    'vote-khufu-boat': ['adam'],
  };
  const arInputs = buildGroupMemberInputs(FAMILY_4, votes, true);
  const adamInput = arInputs.find((m) => m.name === 'Adam')!;
  assert.equal(adamInput.ageGroup, 'child');
  assert.equal(adamInput.title, 'مستكشف عبقرية الهندسة');
});
