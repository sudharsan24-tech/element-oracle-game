import { analyzeChatWithML } from './mlApi';

const test = async () => {
  const result = await analyzeChatWithML([
    {
      role: 'user',
      content: 'I love creating new things and helping my friends.',
    },
    {
      role: 'user',
      content: 'I enjoy planning my projects and learning new ideas.',
    },
  ]);

  console.log('ML RESULT:', result);
};

test();