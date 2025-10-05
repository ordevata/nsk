import { useEffect } from "react";
import { Megaphone } from "lucide-react";
import { AdBlock as AdBlockType } from "@shared/schema";

interface AdBlockProps {
  adBlock: AdBlockType;
}

export default function AdBlock({ adBlock }: AdBlockProps) {
  useEffect(() => {
    // Track impression
    fetch(`/api/ad-blocks/${adBlock.id}/impression`, {
      method: 'POST',
    }).catch(console.error);
  }, [adBlock.id]);

  const handleClick = () => {
    // Track click
    fetch(`/api/ad-blocks/${adBlock.id}/click`, {
      method: 'POST',
    }).catch(console.error);
  };

  return (
    <div 
      className="bg-gradient-to-r from-accent/5 to-secondary/5 rounded-lg p-8 border-2 border-dashed border-accent/20 cursor-pointer hover:border-accent/40 transition-colors"
      onClick={handleClick}
    >
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <div className="flex items-center mb-2">
            <Megaphone className="text-accent mr-2 h-5 w-5" />
            <span className="text-sm font-medium text-accent">Реклама</span>
          </div>
          <div 
            dangerouslySetInnerHTML={{ __html: adBlock.content }}
            className="prose prose-sm max-w-none"
          />
        </div>
      </div>
    </div>
  );
}
