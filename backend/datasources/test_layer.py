from backend.datasources.adapter import DataSourceAdapter
from backend.datasources.semantic import SemanticLayer
import os

def test_datasource_layer():
    # 1. Test Adapter
    adapter = DataSourceAdapter()
    schema = adapter.get_schema()
    print("Schema:", schema)

    assert "T_WAYBILL_DETAIL_H" in schema
    assert "T_TMS_DISPATCH_ORDER" in schema

    sample = adapter.get_table_sample("T_WAYBILL_DETAIL_H", limit=2)
    print("Sample Data:", sample)
    assert len(sample) == 2

    # 2. Test Semantic Layer (Mocking API call if needed, but let's try real if key exists)
    if "GEMINI_API_KEY" in os.environ:
        print("Testing Semantic Enhancement...")
        semantic = SemanticLayer()
        meta = semantic.enhance_metadata(
            "T_WAYBILL_DETAIL_H",
            schema["T_WAYBILL_DETAIL_H"],
            sample
        )
        print("Generated Metadata:", meta.model_dump_json(indent=2))
        assert meta.table_name == "T_WAYBILL_DETAIL_H"
        assert len(meta.fields) > 0
    else:
        print("Skipping Semantic Test (No API Key)")

if __name__ == "__main__":
    test_datasource_layer()
