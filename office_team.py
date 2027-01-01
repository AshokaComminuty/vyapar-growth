import asyncio
import os
from pathlib import Path
from dotenv import load_dotenv
from google.antigravity import Agent, LocalAgentConfig, types
from google.antigravity.utils.interactive import run_interactive_loop

load_dotenv()

AGENTS_DIR = Path(__file__).parent / ".agents" / "agent"


def load_agent_prompt(filename: str) -> str:
    path = AGENTS_DIR / filename
    if not path.exists():
        raise FileNotFoundError(f"Agent definition not found: {path}")
    return path.read_text(encoding="utf-8")


def build_office_team_config() -> LocalAgentConfig:
    specialists = [
        ("office-researcher", "Conducts market, competitor, and factual research and produces structured briefs."),
        ("office-marketing", "Develops campaign strategies, positioning, SEO/GEO plans, and distribution."),
        ("office-designer", "Creates visual direction, presentation decks, document layouts, and creatives."),
        ("office-content-team", "Writes articles, reports, scripts, social copy, and slide content."),
        ("office-pm", "Manages timelines, milestones, dependencies, risk logs, and status reports."),
        ("office-finance", "Handles budgeting, financial models, ROI analysis, and operational spreadsheets."),
        ("office-sales", "Creates pitch decks, client proposals, outreach sequences, and pipeline trackers."),
        ("office-qa", "Performs final proofreading, formula/data verification, visual QA, and compliance checks."),
    ]

    specialist_configs = [
        types.SubagentConfig(
            name=name,
            description=desc,
            system_instruction=load_agent_prompt(f"{name}.md"),
            capabilities=types.SubagentCapabilities(
                agent_behavior=types.AgentBehavior.AUTONOMOUS,
            ),
        )
        for name, desc in specialists
    ]

    hod_config = types.SubagentConfig(
        name="office-hod",
        description="Head of Department — translates CEO strategy into plans and delegates to specialist teams.",
        system_instruction=load_agent_prompt("office-hod.md"),
        capabilities=types.SubagentCapabilities(
            agent_behavior=types.AgentBehavior.AUTONOMOUS,
            allowed_subagents=[name for name, _ in specialists],
        ),
    )

    ceo_instruction = (
        load_agent_prompt("office-ceo.md")
        + "\n\nCompany Mission: We are building an AI-powered software and automation company "
        "specifically for Indian e-commerce sellers (Amazon.in, Flipkart, Meesho, Shopify India, D2C) "
        "and Tier-2/Tier-3 local businesses in India (WhatsApp commerce, GST/invoicing, inventory, "
        "regional-language customer support, and local lead generation).\n"
        "When the user asks for work, reports, or updates, you can answer directly "
        "or delegate to `office-hod` (who coordinates Researcher, Marketing, Designer, "
        "Content Creation Team, PM, Finance, Sales, and QA) and synthesize their reports "
        "into a clear executive response."
    )

    return LocalAgentConfig(
        model="gemini-3.5-flash-lite",
        system_instruction=ceo_instruction,
        subagents=[hod_config, *specialist_configs],
        capabilities=types.CapabilitiesConfig(
            enable_subagents=True,
            max_subagent_depth=3,
            allowed_subagents=["office-hod", *[name for name, _ in specialists]],
        ),
    )


async def main() -> None:
    if not os.getenv("GEMINI_API_KEY"):
        print("Error: GEMINI_API_KEY is not set.")
        print("Get a key at https://aistudio.google.com/app/api-keys and set it in .env or your environment.")
        return

    config = build_office_team_config()
    print("Office AI Agent Team is ready (streaming mode). You are speaking with the CEO.")
    print("Type 'exit' or 'quit' to end.")

    async with Agent(config) as agent:
        while True:
            try:
                user_input = input("User: ").strip()
            except (EOFError, KeyboardInterrupt):
                break
            if not user_input:
                continue
            if user_input.lower() in {"exit", "quit"}:
                break

            print("CEO: ", end="", flush=True)
            response = await agent.chat(user_input)
            async for token in response:
                print(token, end="", flush=True)
            print("\n")


if __name__ == "__main__":
    asyncio.run(main())
