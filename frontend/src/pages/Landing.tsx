
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Wand2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function Landing() {
  const [prompt, setPrompt] = useState('');
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (prompt.trim()) {
      navigate('/workspace', { state: { prompt } });
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4 text-foreground transition-colors duration-300">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-2xl text-center"
      >
        <h1 className="mb-8 text-4xl font-bold tracking-tight sm:text-6xl">
          What do you want to build?
        </h1>
        <p className="mb-12 text-lg text-muted-foreground">
          Describe your dream website and let us build it for you properly.
        </p>

        <form onSubmit={handleSubmit} className="relative mx-auto w-full max-w-xl">
          <div className="relative flex items-center">
            <Input
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="A modern portfolio for a photographer..."
              className="h-14 pr-32 text-lg shadow-lg"
            />
            <div className="absolute right-1 top-1">
              <Button type="submit" size="lg" className="h-12 px-6">
                <Wand2 className="mr-2 h-4 w-4" />
                Generate
              </Button>
            </div>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
