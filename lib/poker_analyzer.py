import sys
import json
from pokerkit import parse_range, calculate_equities, Deck, StandardHighHand

def analyze_range(range_str):
    try:
        combos = parse_range(range_str)
        return {"success": True, "combos_count": len(combos)}
    except Exception as e:
        return {"success": False, "error": str(e)}

def calculate_equity(ranges_list, board_cards=()):
    try:
        # Convert string ranges to PokerKit ranges
        pk_ranges = [parse_range(r) for r in ranges_list]
        equities = calculate_equities(
            pk_ranges,
            board_cards,
            len(pk_ranges),
            5,
            Deck.STANDARD,
            (StandardHighHand,),
            sample_count=1000
        )
        return {"success": True, "equities": equities}
    except Exception as e:
        return {"success": False, "error": str(e)}

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(json.dumps({"error": "No command provided"}))
        sys.exit(1)

    command = sys.argv[1]
    
    if command == "analyze_range":
        range_input = sys.argv[2]
        print(json.dumps(analyze_range(range_input)))
    elif command == "calculate_equity":
        ranges_input = json.loads(sys.argv[2])
        board_input = json.loads(sys.argv[3]) if len(sys.argv) > 3 else []
        print(json.dumps(calculate_equity(ranges_input, board_input)))
    else:
        print(json.dumps({"error": "Unknown command"}))
