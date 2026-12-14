import { Annotation, END, START, StateGraph } from '@langchain/langgraph';
import { getChatModel } from '../providers/llm.js';
import { knowledgeService } from '../services/knowledgeService.js';
import { createAgentNodes } from './nodes.js';

export const AgentState = Annotation.Root({
  question: Annotation(),
  team: Annotation(),
  allowedTeams: Annotation(),
  activeQuery: Annotation(),
  rewriteCount: Annotation({ reducer: (_prev, next) => next, default: () => 0 }),
  retrievedDocs: Annotation({ reducer: (_prev, next) => next, default: () => [] }),
  sufficiency: Annotation(),
  grounded: Annotation({ reducer: (_prev, next) => next, default: () => false }),
  answer: Annotation({ reducer: (_prev, next) => next, default: () => '' }),
  citations: Annotation({ reducer: (_prev, next) => next, default: () => [] }),
  status: Annotation(),
});

export function buildKnowledgeGraph({ llm = getChatModel(), knowledge = knowledgeService } = {}) {
  const nodes = createAgentNodes({ llm, knowledge });

  const graph = new StateGraph(AgentState)
    .addNode('classifyQuery', nodes.classifyQuery)
    .addNode('retrieveDocs', nodes.retrieveDocs)
    .addNode('gradeRelevance', nodes.gradeRelevance)
    .addNode('rewriteQuery', nodes.rewriteQuery)
    .addNode('generateAnswer', nodes.generateAnswer)
    .addNode('validateGrounding', nodes.validateGrounding)
    .addNode('abstain', nodes.abstain)
    .addEdge(START, 'classifyQuery')
    .addConditionalEdges('classifyQuery', (state) => (state.activeQuery ? 'retrieveDocs' : 'abstain'), {
      retrieveDocs: 'retrieveDocs',
      abstain: 'abstain',
    })
    .addEdge('retrieveDocs', 'gradeRelevance')
    .addConditionalEdges(
      'gradeRelevance',
      (state) => {
        if (state.sufficiency === 'sufficient') return 'generateAnswer';
        if ((state.rewriteCount || 0) < 1) return 'rewriteQuery';
        return 'abstain';
      },
      {
        generateAnswer: 'generateAnswer',
        rewriteQuery: 'rewriteQuery',
        abstain: 'abstain',
      }
    )
    .addEdge('rewriteQuery', 'retrieveDocs')
    .addEdge('generateAnswer', 'validateGrounding')
    .addConditionalEdges('validateGrounding', (state) => (state.grounded ? 'done' : 'abstain'), {
      done: END,
      abstain: 'abstain',
    })
    .addEdge('abstain', END);

  // const graph = new StateGraph(AgentState)
  //   .addNode('classifyQuery', nodes.classifyQuery)
  //   .addNode('retrieveDocs', nodes.retrieveDocs)
  //   .addNode('generateAnswer', nodes.generateAnswer)
  //   .addEdge(START, 'classifyQuery')
  //   .addEdge('classifyQuery', 'retrieveDocs')
  //   .addEdge('retrieveDocs', 'generateAnswer')
  //   .addEdge('generateAnswer', END);

  return graph.compile();
}

let _compiled = null;

export async function askQuestion({ question, team, allowedTeams }) {
  if (!_compiled) {
    _compiled = buildKnowledgeGraph();
  }
  const result = await _compiled.invoke({ question, team, allowedTeams });
  return {
    answer: result.answer,
    citations: result.citations || [],
    status: result.status || 'not_found',
    rewrite_count: result.rewriteCount || 0,
  };
}

